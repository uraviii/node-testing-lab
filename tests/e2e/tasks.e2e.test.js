// Dentro del contenedor "app", BASE_URL ya viene definida por
// Compose. El valor de respaldo sirve para ejecucion local.
const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

test("el servicio responde en /health", async () => {
  const res = await fetch(`${BASE_URL}/health`);
  const body = await res.json();

  expect(res.status).toBe(200);
  expect(body.status).toBe("ok");
});

describe("Flujo completo de una tarea (E2E)", () => {

  test("crear -> consultar -> completar -> eliminar", async () => {
    // ---- PASO 1: CREAR ----
    // fetch() emite una peticion HTTP REAL por la red.
        const resCrear = await fetch(`${BASE_URL}/tasks`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                title: "Preparar la practica",
                priority: "alta"
            }),
        });
            expect(resCrear.status).toBe(201);

            const tarea = await resCrear.json();
            const id = tarea.id;
            expect(tarea.priority).toBe("alta");

        // ---- PASO 2: CONSULTAR ----
        const resConsultar = await fetch(`${BASE_URL}/tasks/${id}`);
        expect(resConsultar.status).toBe(200);

        const consultada = await resConsultar.json();
        expect(consultada.done).toBe(false);
        expect(consultada.priority).toBe("alta");

        // ---- PASO 3: COMPLETAR ----
        const resCompletar = await fetch(`${BASE_URL}/tasks/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ done: true }),
        });
        expect(resCompletar.status).toBe(200);

        const completada = await resCompletar.json();
        expect(completada.done).toBe(true);

        // ---- PASO 4: ELIMINAR ----
        const resEliminar = await fetch(`${BASE_URL}/tasks/${id}`, {
            method: "DELETE",
        });
        expect(resEliminar.status).toBe(204);

        // ---- PASO 5: CONFIRMAR QUE YA NO EXISTE ----
        const resFinal = await fetch(`${BASE_URL}/tasks/${id}`);
        expect(resFinal.status).toBe(404);
    });
});

test("POST /tasks con cuerpo vacío devuelve 400 (E2E)", async () => {
    const res = await fetch(`${BASE_URL}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}), // Enviamos un cuerpo vacío
    });

    expect(res.status).toBe(400);
});

// --- 7.5 Ejercicio 3.4: Idempotencia del borrado ---
test("DELETE /tasks/:id responde 204 la primera vez y 404 la segunda (E2E)", async () => {
    // 1. Crear la tarea temporal
    const resCrear = await fetch(`${BASE_URL}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Tarea para probar borrado doble" }),
    });
    const tarea = await resCrear.json();
    const id = tarea.id;

    // 2. Primera eliminación (debe ser exitosa)
    const resEliminar1 = await fetch(`${BASE_URL}/tasks/${id}`, {
        method: "DELETE",
    });
    expect(resEliminar1.status).toBe(204);

    // 3. Segunda eliminación consecutiva (ya no existe, debe ser 404)
    const resEliminar2 = await fetch(`${BASE_URL}/tasks/${id}`, {
        method: "DELETE",
    });
    expect(resEliminar2.status).toBe(404);
});


// --- 7.6 Ejercicio 3.5: Sondeo del listado ---
test("GET /tasks devuelve un arreglo y el Content-Type es application/json (E2E)", async () => {
    const res = await fetch(`${BASE_URL}/tasks`);
    
    // Verificamos que la petición fue exitosa
    expect(res.status).toBe(200);

    // Verificamos el encabezado Content-Type
    const contentType = res.headers.get("content-type");
    expect(contentType).toContain("application/json");

    // Parseamos el JSON y verificamos que sea un arreglo
    const body = await res.json();
    expect(Array.isArray(body)).toBe(true);
});

test("POST /tasks crea una tarea con prioridad alta (E2E)", async () => {

    const response = await fetch(`${BASE_URL}/tasks`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            title: "Preparar la práctica",
            priority: "alta"
        })
    });

    expect(response.status).toBe(201);

    const task = await response.json();

    expect(task.title).toBe("Preparar la práctica");
    expect(task.priority).toBe("alta");

});