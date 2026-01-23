# Shatyr API Deployment Guide

## Скрипты для управления сервисом

### start-api.sh
Запускает Java-сервис с профилем `prod` на Ubuntu сервере.

**Использование:**
```bash
./start-api.sh
```

**Что делает скрипт:**
- Проверяет наличие JAR файла (`api-1.0.0.jar`)
- Проверяет установку Java 17+
- Создает необходимые директории (`/opt/shatyr`, `/opt/shatyr/logs`)
- Запускает приложение в фоновом режиме с профилем `prod`
- Сохраняет PID процесса
- Записывает логи в `/opt/shatyr/logs/shatyr-api.log`

**Требования:**
- Java 17 или выше
- JAR файл должен быть собран: `mvn clean package`
- JAR файл должен находиться в `target/api-1.0.0.jar` или в корне папки `api/`

### stop-api.sh
Останавливает запущенный сервис.

**Использование:**
```bash
./stop-api.sh
```

**Что делает скрипт:**
- Находит процесс по PID файлу
- Выполняет graceful shutdown
- При необходимости выполняет force kill
- Удаляет PID файл

### status-api.sh
Показывает статус сервиса.

**Использование:**
```bash
./status-api.sh
```

**Что показывает:**
- Статус запуска (запущен/остановлен)
- PID процесса
- Информацию о процессе
- Статус порта 8091
- Последние 5 строк логов

## Установка на Ubuntu сервере

1. **Установите Java 17:**
```bash
sudo apt update
sudo apt install openjdk-17-jdk
```

2. **Соберите проект:**
```bash
cd api
mvn clean package -DskipTests
```

3. **Скопируйте JAR файл и скрипты на сервер:**
```bash
# На вашем локальном компьютере
scp target/api-1.0.0.jar user@server:/opt/shatyr/
scp start-api.sh stop-api.sh status-api.sh user@server:/opt/shatyr/
```

4. **На сервере сделайте скрипты исполняемыми:**
```bash
chmod +x /opt/shatyr/*.sh
```

5. **Запустите сервис:**
```bash
/opt/shatyr/start-api.sh
```

## Настройка

Скрипт использует следующие настройки (можно изменить в `start-api.sh`):
- **APP_DIR**: `/opt/shatyr` - директория приложения
- **LOG_DIR**: `/opt/shatyr/logs` - директория логов
- **JAVA_OPTS**: `-Xms512m -Xmx1024m -XX:+UseG1GC` - параметры JVM
- **SPRING_PROFILE**: `prod` - профиль Spring Boot
- **SERVER_PORT**: `8091` - порт сервера (из application-prod.yml)

## Проверка работы

После запуска проверьте:
```bash
# Статус
/opt/shatyr/status-api.sh

# Логи
tail -f /opt/shatyr/logs/shatyr-api.log

# Проверка порта
netstat -tlnp | grep 8091
```

## Автозапуск при перезагрузке (опционально)

Для автоматического запуска при перезагрузке сервера создайте systemd service:

```bash
sudo nano /etc/systemd/system/shatyr-api.service
```

Содержимое:
```ini
[Unit]
Description=Shatyr API Service
After=network.target postgresql.service

[Service]
Type=forking
User=your-user
WorkingDirectory=/opt/shatyr
ExecStart=/opt/shatyr/start-api.sh
ExecStop=/opt/shatyr/stop-api.sh
PIDFile=/opt/shatyr/shatyr-api.pid
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Затем:
```bash
sudo systemctl daemon-reload
sudo systemctl enable shatyr-api
sudo systemctl start shatyr-api
```
