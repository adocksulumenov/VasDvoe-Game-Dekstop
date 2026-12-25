param([string]$json,[string]$out)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Media.SpeechSynthesis.SpeechSynthesizer,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]
$asTask=([System.WindowsRuntimeSystemExtensions].GetMethods()|?{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0]
$lines=Get-Content -Raw -Encoding UTF8 $json|ConvertFrom-Json
$voices=[Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices
foreach($l in $lines){
  $s=New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
  $s.Voice=$voices|?{$_.DisplayName -like "*$($l.v)*"}|Select-Object -First 1
  $ssml="<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='ru-RU'><prosody rate='$($l.r)' pitch='$($l.p)'>$($l.t)</prosody></speak>"
  $st=$asTask.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream]).Invoke($null,@($s.SynthesizeSsmlToStreamAsync($ssml)))
  $st.Wait(); $r=$st.Result
  $n=[System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($r)
  $f=[System.IO.File]::Create((Join-Path $out "$($l.id).wav")); $n.CopyTo($f); $f.Close(); $n.Close()
}
"done: $($lines.Count)"
