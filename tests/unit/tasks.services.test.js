const {
  createTask,
  getTaskById,
  listTasks
} = require("../../src/services/tasks.service");

describe("createTask (prueba unitaria)", () => {

  test("crea la tarea cuando el titulo es válido", async () => {

    // Arrange
    const fakePool = {
      query: jest.fn().mockResolvedValue({
        rows: [
          {
            id: 1,
            title: "Estudiar",
            done: false
          }
        ]
      })
    };

    // Act
    const result = await createTask(fakePool, {
      title: "Estudiar"
    });

    // Assert
    expect(result.id).toBe(1);
    expect(result.title).toBe("Estudiar");
    expect(fakePool.query).toHaveBeenCalledTimes(1);
  });

});

test("rechaza la tarea si el titulo está vacío", async () => {

  const fakePool = {
    query: jest.fn()
  };

  await expect(
    createTask(fakePool, {
      title: "   "
    })
  ).rejects.toThrow("El titulo es obligatorio");

  expect(fakePool.query).not.toHaveBeenCalled();

});

test("elimina los espacios sobrantes del título", async () => {

  const fakePool = {
    query: jest.fn().mockResolvedValue({
      rows: [
        {
          id: 1,
          title: "Estudiar"
        }
      ]
    })
  };

  await createTask(fakePool, {
    title: "   Estudiar   "
  });

  expect(fakePool.query).toHaveBeenCalledWith(
    expect.stringContaining("INSERT"),
    ["Estudiar"]
  );

});

test("getTaskById devuelve null cuando no hay resultados", async () => {

  const fakePool = {
    query: jest.fn().mockResolvedValue({
      rows: []
    })
  };

  const result = await getTaskById(fakePool, 999);

  expect(result).toBeNull();

});

test("rechaza un título que no sea una cadena", async () => {

  const fakePool = {
    query: jest.fn()
  };

  await expect(
    createTask(fakePool, {
      title: 42
    })
  ).rejects.toThrow();

  expect(fakePool.query).not.toHaveBeenCalled();

});

test("listTasks propaga el error de la base de datos", async () => {

  const fakePool = {
    query: jest.fn().mockRejectedValue(
      new Error("connection refused")
    )
  };

  await expect(
    listTasks(fakePool)
  ).rejects.toThrow("connection refused");

});