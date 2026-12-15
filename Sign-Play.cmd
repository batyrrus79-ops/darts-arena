@echo off
setlocal
cd /d "%~dp0"
if defined JAVA_HOME set "PATH=%JAVA_HOME%\bin;%PATH%"
where jarsigner.exe >nul 2>nul || (echo Install JDK 21 and set JAVA_HOME. & goto fail)
set "KEYDIR=%USERPROFILE%\DartsArenaKeys"
set "KEY=%KEYDIR%\upload.p12"
set "AAB=Darts-Arena-1.4.1-unsigned.aab"
if not exist "%AAB%" set "AAB=build\out\Darts-Arena-1.4.1-unsigned.aab"
if not exist "%AAB%" (echo Missing AAB. Extract the entire archive first. & goto fail)
if not exist "%KEYDIR%" mkdir "%KEYDIR%"
if not exist "%KEYDIR%" goto fail
if exist "%KEY%" goto sign
echo First release only. If you already have an upload key, restore it instead.
choice /C YN /M "Create a new upload key"
if errorlevel 2 goto fail
keytool -genkeypair -storetype PKCS12 -keystore "%KEY%" -alias upload -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Darts Arena Upload" || goto fail
:sign
jarsigner -keystore "%KEY%" -storetype PKCS12 -digestalg SHA-256 -sigalg SHA256withRSA -signedjar "Darts-Arena-1.4.1-Play.aab" "%AAB%" upload || goto fail
jarsigner -verify "Darts-Arena-1.4.1-Play.aab" || goto fail
echo Signed Darts-Arena-1.4.1-Play.aab
echo Back up "%KEY%" privately and keep the password safe.
pause
exit /b 0
:fail
echo Signing did not finish. Do not upload the file.
pause
exit /b 1
