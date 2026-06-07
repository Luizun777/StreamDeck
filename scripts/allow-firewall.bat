@echo off
REM ====================================================================
REM  StreamDesck - Abrir el puerto del servidor (8231) en el firewall.
REM  Necesario para emparejar por WiFi (escaneando el QR).
REM  USO: clic derecho en este archivo -> "Ejecutar como administrador".
REM ====================================================================
netsh advfirewall firewall add rule name="StreamDesck 8231" dir=in action=allow protocol=TCP localport=8231
echo.
echo Listo. El puerto 8231 quedo permitido. Ya puedes emparejar por WiFi.
echo (Tambien conviene marcar tu red WiFi como "Privada" en Ajustes de Windows.)
echo.
pause
