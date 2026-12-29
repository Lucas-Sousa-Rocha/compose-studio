(function (root) {
  'use strict';
  // CMD's line limit is 8191 characters. Leave a margin for the shell.
  const MAX_CMD_LENGTH = 7900;
  const file = 'docker-compose.yml';
  const cli = 'docker compose -f ' + file;
  const start = cli + ' up -d';
  const check = cli + ' config --quiet';
  const prefix = 'rem CS64:';

  function encode(yaml) {
    const bytes = new TextEncoder().encode(yaml);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    }
    return btoa(binary);
  }

  function writePowerShell(payload) {
    // The payload is strictly data, never PowerShell code. CreateNew protects existing YAML.
    const source =
      "$ErrorActionPreference='Stop'; try { " +
      payload +
      '; $bytes=[Convert]::FromBase64String($encoded); ' +
      "$path=Join-Path (Get-Location).Path '" +
      file +
      "'; " +
      '$stream=[IO.File]::Open($path,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write); ' +
      'try { $stream.Write($bytes,0,$bytes.Length) } finally { $stream.Dispose() }; ' +
      'exit 0 } catch { [Console]::Error.WriteLine($_.Exception.Message); exit 1 }';
    return 'powershell.exe -NoProfile -NonInteractive -Command "' + source + '"';
  }

  function command(yaml) {
    const encoded = encode(yaml);
    const line =
      'docker compose version >nul && ' +
      writePowerShell("$encoded='" + encoded + "'") +
      ' && ' +
      check +
      ' && ' +
      start;
    return line.length <= MAX_CMD_LENGTH ? line : null;
  }

  function script(yaml) {
    const encoded = encode(yaml);
    const data = encoded.match(/.{1,512}/g) || [];
    const read =
      "$encoded=''; foreach($line in [IO.File]::ReadAllLines($env:COMPOSE_STUDIO_SCRIPT)) { " +
      "if($line.StartsWith('" +
      prefix +
      "')) { $encoded += $line.Substring(" +
      prefix.length +
      ') } }';
    return [
      '@echo off',
      'setlocal DisableDelayedExpansion',
      'rem Compose Studio - Run from the desired project directory.',
      'rem This file contains credentials in the embedded YAML. Keep it private.',
      'set "COMPOSE_STUDIO_SCRIPT=%~f0"',
      'docker compose version >nul',
      'if errorlevel 1 exit /b 1',
      writePowerShell(read),
      'if errorlevel 1 exit /b 1',
      check,
      'if errorlevel 1 exit /b 1',
      start,
      'exit /b %errorlevel%',
      ...data.map((chunk) => prefix + chunk),
      '',
    ].join('\r\n');
  }

  const api = { command, script, MAX_CMD_LENGTH };
  if (typeof module !== 'undefined') module.exports = api;
  else root.ComposeWindows = api;
})(globalThis);
