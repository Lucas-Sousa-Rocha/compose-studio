"""Validate each generated document with the Compose Specification and actual Compose CLI.
Usage: node tests/matrix.test.cjs /tmp/matrix.ndjson
python tests/validate_matrix.py /tmp/matrix.ndjson /tmp/compose-spec.json /path/to/docker-compose
No Docker daemon or containers required.
"""
import concurrent.futures, json, os, subprocess, sys, yaml, jsonschema
matrix, schema_file, compose = sys.argv[1:]
with open(matrix) as f:
    cases = [json.loads(line) for line in f]
with open(schema_file) as f:
    schema = json.load(f)
validator_cls=jsonschema.validators.validator_for(schema)
validator_cls.check_schema(schema)
validator=validator_cls(schema)
def check(c):
    doc = yaml.load(c['yaml'], Loader=yaml.CSafeLoader)
    validator.validate(doc)
    assert set(doc['services']) == {s['name'] for s in c['expected']}
    assert doc['name']==c['project']
    assert c['network'] in doc['networks']
    result = subprocess.run([compose,'-f','-','config','--format','json'],input=c['yaml'],text=True,capture_output=True,timeout=20)
    assert result.returncode==0,result.stderr
    model=json.loads(result.stdout)
    assert model['name']==c['project']
    assert set(model['services']) == {s['name'] for s in c['expected']}
    for s in c['expected']:
        v=model['services'][s['name']]
        assert v['image']==s['image']
        assert v.get('container_name')==s['container']
        assert v.get('restart','no')==s['restart']
        assert bool(v.get('gpus'))==s['gpus']
        assert c['network'] in v['networks']
        src=doc['services'][s['name']]
        assert set(v.get('environment',{}))==set(src.get('environment',{}))
        if 'command' in src:
            assert isinstance(v.get('command'),list) and len(v['command'])==len(src['command'])
        if s['publish']:
            expected={(int(s['hostPort']),int(s['port']),'tcp')}|{(x['host'],x['port'],x['protocol']) for x in s.get('extraPorts',[])}
            actual={(int(port['published']),int(port['target']),port['protocol']) for port in v['ports']}
            assert actual==expected,(actual,expected)
            if s['bind']=='127.0.0.1': assert all(port['host_ip']=='127.0.0.1' for port in v['ports'])
        else: assert not v.get('ports')
        if s['volume']:
            assert len(v['volumes'])==1
            volume=v['volumes'][0]
            assert volume['source']==s['volume'] and volume['target']==s['mount']
            assert s['volume'] in model['volumes']
        else: assert not v.get('volumes')
        assert set(v.get('depends_on', {}))==set(s['dependencies'])
    if c['label']=='literal-credentials':
        env=doc['services']['custom']['environment']
        assert env['UNICODE']=='a\u0085b\u2028c\u2029d'
        assert env['DOLLAR']=='$$'+'{X} $$$$'
        assert env['EMPTY']==''
        assert model['services']['custom']['environment']['UNICODE']==env['UNICODE']
    return c['label']
success=0; failures=[]
workers=min(6,os.cpu_count() or 2)
def safe(c):
    try: return check(c), None
    except Exception as err: return c['label'],str(err)
with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
    for label, error in pool.map(safe,cases):
        if error is not None: failures.append((label,error))
        else: success+=1
        if (success+len(failures))%250==0: print(f'{success} passed, {len(failures)} failed',flush=True)
print(json.dumps({'passed':success,'failed':len(failures),'first_failures':failures[:10]},ensure_ascii=False),flush=True)
sys.exit(bool(failures))
