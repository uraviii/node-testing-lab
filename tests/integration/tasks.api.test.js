const request = require("supertest");
const { Pool } = require("pg");
const { createApp } = require ("../../src/app");

const TEST_DATABASE_URL =
    process.env.TEST_DATABASE_URL ||
    "postgres://labuser:labpass@localhost:5433/tasksdb_test";

let pool;
let app;

//Se ejecuta UNA vez, antes de todas las pruebas del archivo.
beforeAll(() => {
    pool = new Pool({ connectionString: TEST_DATABASE_URL });
    app = createApp(pool);
});

// Se ejecuta UNA vez, al terminar todas las pruebas
afterAll(async () => {
    await pool.end(); // cierra la conexíon para que Jest finalice limpio
});

// Se ejecuta ANTES DE CADA prueba individual.
beforeEach(async () => {
    // Cada prueba debe ser independiente de las demas.
    await pool.query("TRUNCATE TABLE tasks RESTART IDENTITY");
});

describe("POST /tasks (integracion con PostgreSQL real)", () => {
    
    test("crea una tarea y queda guardada en la base de datos", async () => {

        // 1. ACTUAR: peticion HTTP contra la app en memoria.
        const res = await request(app)
        .post("/tasks")
        .send({ title: "Estudiar para el examen", priority: "alta" });

        // 2. VERIFICAR LA RESPUESTA HTTP.
        expect(res.status).toBe(201);
        expect(res.body.title).toBe("Estudiar para el examen");
        expect(res.body.priority).toBe("alta");

        // 3. VERIFICAR CONTRA LA BASE DE DATOS REAL.
        // Esto es lo que distingue a una prueba de integracion:
        // no confiamos solo en la respuesta de la API.
        const { rows } = await pool.query(
        "SELECT * FROM tasks WHERE id = $1",
        [res.body.id]
        );
        expect(rows).toHaveLength(1);
        expect(rows[0].title).toBe("Estudiar para el examen");
        expect(rows[0].priority).toBe("alta");
    });
});

test("responde 400 si falta el titulo y no inserta nada", async () => {
    const res = await request(app).post("/tasks").send({});

    expect(res.status).toBe(400);

    // Confirmamos contra la BD real que NO se inserto ninguna fila.
    const { rows } = await pool.query("SELECT * FROM tasks");
    expect(rows).toHaveLength(0);
});

test("GET /tasks/:id devuelve 404 si la tarea no existe", async () => {
    const res = await request(app).get("/tasks/9999");
    expect(res.status).toBe(404);
});

test("PUT /tasks/:id actualiza el estado en la base de datos", async () => {
    // Primero creamos la tarea que vamos a actualizar.
    const creada = await request(app)
        .post("/tasks")
        .send({ title: "Lavar el auto" });

    const res = await request(app)
        .put(`/tasks/${creada.body.id}`)
        .send({ done: true });

    expect(res.status).toBe(200);
    expect(res.body.done).toBe(true);

    const { rows } = await pool.query(
        "SELECT done FROM tasks WHERE id = $1",
        [creada.body.id]
    );
    expect(rows[0].done).toBe(true);
});

test("DELETE /tasks/:id elimina la fila de la base de datos", async () => {
    const creada = await request(app)
        .post("/tasks")
        .send({ title: "Tarea temporal" });

    const res = await request(app).delete(`/tasks/${creada.body.id}`);
    expect(res.status).toBe(204);

    const { rows } = await pool.query(
        "SELECT * FROM tasks WHERE id = $1",
        [creada.body.id]
    );
    expect(rows).toHaveLength(0);
});

test("GET /tasks devuelve exactamente tres tareas ordenadas por id ascendente", async () => {

    // Crear la primera tarea
    await request(app)
        .post("/tasks")
        .send({ title: "Tarea 1" });

    // Crear la segunda tarea
    await request(app)
        .post("/tasks")
        .send({ title: "Tarea 2" });

    // Crear la tercera tarea
    await request(app)
        .post("/tasks")
        .send({ title: "Tarea 3" });

    // Obtener el listado
    const response = await request(app)
        .get("/tasks");

    expect(response.statusCode).toBe(200);

    // Deben existir exactamente tres tareas
    expect(response.body).toHaveLength(3);

    // Verificar el orden por id
    expect(response.body[0].id).toBe(1);
    expect(response.body[1].id).toBe(2);
    expect(response.body[2].id).toBe(3);

    // Verificar los títulos
    expect(response.body[0].title).toBe("Tarea 1");
    expect(response.body[1].title).toBe("Tarea 2");
    expect(response.body[2].title).toBe("Tarea 3");

    expect(response.body[0].priority).toBe("media");
    expect(response.body[1].priority).toBe("media");
    expect(response.body[2].priority).toBe("media");

});

test("guarda la prioridad en la base de datos", async () => {

  const response = await request(app)
    .post("/tasks")
    .send({
      title: "Segreg",
      priority: "alta"
    });

  expect(response.status).toBe(201);
  expect(response.body.priority).toBe("alta");

  const { rows } = await pool.query(
    "SELECT priority FROM tasks WHERE id = $1",
    [response.body.id]
  );

  expect(rows).toHaveLength(1);
  expect(rows[0].priority).toBe("alta");

});