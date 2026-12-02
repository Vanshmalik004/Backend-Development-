# Containerized Todo Application

A full-stack Todo web application built with Node.js and Express, packaged with Docker, and configured for persistent local storage via a host-mounted volume.

## Application Description

The application allows users to manage tasks through a web UI and REST API:
- **Create** new tasks with a title and optional notes
- **View** all tasks and filter by All, Active, or Completed
- **Update** task titles, notes, and completion status
- **Delete** tasks

All task data is persisted as JSON in `todos.json` inside the configured `DATA_DIR` directory (`/app/data` inside the container, mapped to `./docker-data` on the host).

## Technologies Used

- **Runtime:** Node.js (v22 Alpine in Docker)
- **Backend Framework:** Express.js (`express`)
- **Frontend:** Semantic HTML5, CSS3, Vanilla JavaScript
- **Storage:** File-based JSON persistence (`DATA_DIR/todos.json`)
- **Containerization:** Docker

## Project Structure

```text
todo-docker-app/
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── src/
│   └── storage.js
├── docker-data/
│   └── todos.json
├── server.js
├── package.json
├── package-lock.json
├── Dockerfile
├── .dockerignore
└── README.md
```

## Local Setup Instructions

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the server locally:
   ```bash
   npm start
   ```
3. Open your browser at:
   ```text
   http://localhost:3000
   ```
   When running locally without `DATA_DIR` set, data is saved to `./docker-data/todos.json`.

## Docker Image Build Command

Build the Docker image from the project root:

```bash
docker build -t todo-app:v1 .
```

Verify the built image:

```bash
docker images
```

## Docker Run Command

Run the container in detached mode with port mapping (`8080` on host -> `3000` in container) and local volume mapping:

### macOS / Linux

```bash
docker run -d \
  --name todo-app \
  -p 8080:3000 \
  -v "$(pwd)/docker-data:/app/data" \
  todo-app:v1
```

### Windows PowerShell

```powershell
docker run -d `
  --name todo-app `
  -p 8080:3000 `
  -v "${PWD}/docker-data:/app/data" `
  todo-app:v1
```

## Application URL

Once the container is running, open:

```text
http://localhost:8080
```

## Volume Mapping Explanation

The `-v "$(pwd)/docker-data:/app/data"` flag bind-mounts the host `./docker-data` directory directly to `/app/data` inside the container:
- Inside the container, `ENV DATA_DIR=/app/data` instructs `server.js` to read and write `/app/data/todos.json`.
- Because `/app/data` is mapped to `./docker-data` on your host machine, changes made in the containerized app are written immediately to `./docker-data/todos.json`.
- Container filesystems are ephemeral and lost when a container is removed, but host-mounted volume data survives container restarts, stops, and removals.

## Data Persistence Test Instructions

1. Start the container with the volume mount and open `http://localhost:8080`.
2. Create one or more tasks in the browser.
3. Verify the saved JSON data on your host:
   ```bash
   cat docker-data/todos.json
   ```
4. Stop and remove the running container:
   ```bash
   docker stop todo-app
   docker rm todo-app
   ```
5. Recreate the container using the exact same volume mount:
   ```bash
   docker run -d \
     --name todo-app \
     -p 8080:3000 \
     -v "$(pwd)/docker-data:/app/data" \
     todo-app:v1
   ```
6. Refresh `http://localhost:8080` — all previously created tasks are still present.

## Useful Docker Commands

```bash
# Build the image
docker build -t todo-app:v1 .

# Run container with port and volume mapping
docker run -d --name todo-app -p 8080:3000 -v "$(pwd)/docker-data:/app/data" todo-app:v1

# List running containers
docker ps

# View container logs
docker logs todo-app

# Inspect files inside the running container
docker exec -it todo-app ls -la /app/data

# Stop the container
docker stop todo-app

# Remove the container
docker rm todo-app
```
