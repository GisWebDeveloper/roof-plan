# Shatyr Project

Проект состоит из двух частей:
- **api** - Spring Boot REST API с JWT аутентификацией
- **web** - Angular веб-приложение

## Технологический стек

### API (Java)
- Java 17
- Spring Boot 3.2.0
- PostgreSQL 15
- Flyway для миграций БД
- JWT для аутентификации
- Spring Security
- Swagger/OpenAPI 3 для документации API

### Web (Angular)
- Angular 17
- TypeScript
- RxJS

### Инфраструктура
- Docker & Docker Compose

## Быстрый старт

### Запуск через Docker Compose

```bash
docker-compose up -d
```

Это запустит:
- PostgreSQL на порту 5432
- API на порту 8080
- Web на порту 4200

### Локальная разработка

#### API

```bash
cd api
mvn clean install
mvn spring-boot:run
```

Требования:
- Java 17
- Maven 3.9+
- PostgreSQL (локально или через Docker)

Настройки в `api/src/main/resources/application.yml`

#### Web

```bash
cd web
npm install
npm start
```

Требования:
- Node.js 20+
- npm

## Структура проекта

```
shatyr/
├── api/                 # Spring Boot API
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/shatyr/
│   │   │   └── resources/
│   │   │       ├── application.yml
│   │   │       └── db/migration/  # Flyway миграции
│   └── Dockerfile
├── web/                 # Angular приложение
│   ├── src/
│   │   ├── app/
│   │   │   ├── components/
│   │   │   ├── services/
│   │   │   └── app.component.ts
│   └── Dockerfile
└── docker-compose.yml
```

## API Endpoints

### Swagger UI
После запуска приложения документация API доступна по адресу:
- **Swagger UI**: http://localhost:8080/swagger-ui.html
- **OpenAPI JSON**: http://localhost:8080/api-docs

В Swagger UI можно:
- Просмотреть все доступные endpoints
- Протестировать API прямо из браузера
- Авторизоваться через JWT токен (кнопка "Authorize")

### Аутентификация
- `POST /api/auth/login` - Вход в систему (логин: email или phone)

> Саморегистрация выключена. Пользователей/компании создаёт ADMIN.

### Пользователи
- `GET /api/users/me` - Получить текущего пользователя (требует JWT токен)
- `PUT /api/users/me` - Обновить свой профиль (USER)
- `GET /api/users` - Получить всех пользователей (OWNER, ADMIN)
- `GET /api/users/{id}` - Получить пользователя по ID (OWNER, ADMIN)
- `PUT /api/users/{id}` - Обновить пользователя (OWNER, ADMIN)
- `PUT /api/users/{id}/block` - Заблокировать пользователя (OWNER, ADMIN)
- `PUT /api/users/{id}/unblock` - Разблокировать пользователя (OWNER, ADMIN)
- `DELETE /api/users/{id}` - Удалить пользователя (только ADMIN)

### Компании
- `GET /api/companies` - Получить все компании (только ADMIN)
- `GET /api/companies/{id}` - Получить компанию по ID (только ADMIN)
- `PUT /api/companies/{id}` - Обновить компанию (только ADMIN)
- `DELETE /api/companies/{id}` - Удалить компанию (только ADMIN)

### ADMIN (создание компании и пользователей)
- `POST /api/admin/companies` - Создать компанию + OWNER (только ADMIN)
- `POST /api/admin/users` - Создать USER в компании (только ADMIN)

## Переменные окружения

### API
- `DB_HOST` - хост PostgreSQL (по умолчанию: localhost)
- `DB_PORT` - порт PostgreSQL (по умолчанию: 5432)
- `DB_NAME` - имя базы данных (по умолчанию: shatyr)
- `DB_USER` - пользователь БД (по умолчанию: postgres)
- `DB_PASSWORD` - пароль БД (по умолчанию: postgres)
- `JWT_SECRET` - секретный ключ для JWT (обязательно изменить в продакшене!)
- `JWT_EXPIRATION` - время жизни токена в миллисекундах (по умолчанию: 86400000 = 24 часа)

## Примечания

- В продакшене обязательно измените `JWT_SECRET` на безопасный случайный ключ (минимум 32 символа)
- Для генерации безопасного ключа можно использовать:
  ```bash
  openssl rand -base64 32
  ```
