const express = require('express')
const path = require('path')
const sqlite3 = require('sqlite3')
const {open} = require('sqlite')

const app = express()
app.use(express.json())

const dbPath = path.join(__dirname, 'todoApplication.db')
let db = null

const validPriorities = ['HIGH', 'MEDIUM', 'LOW']
const validStatuses = ['TO DO', 'IN PROGRESS', 'DONE']

const initializeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })

    // Creating table
    await db.exec(`
      CREATE TABLE IF NOT EXISTS todo (
        id INTEGER PRIMARY KEY,
        todo TEXT,
        priority TEXT,
        status TEXT
      );
    `)

    app.listen(3000, () => {
      console.log('Server Running at http://localhost:3000/')
    })
  } catch (e) {
    console.log(`DB Error: ${e.message}`)
    process.exit(1)
  }
}

initializeDBAndServer()

/*
API 1
GET /todos/
Handles filtering scenarios
*/
app.get('/todos/', async (request, response) => {
  const {status, priority, search_q} = request.query

  let query = `SELECT * FROM todo`
  let conditions = []

  if (status !== undefined) {
    if (!validStatuses.includes(status)) {
      response.status(400).send('Invalid Todo Status')
      return
    }
    conditions.push(`status = '${status}'`)
  }

  if (priority !== undefined) {
    if (!validPriorities.includes(priority)) {
      response.status(400).send('Invalid Todo Priority')
      return
    }
    conditions.push(`priority = '${priority}'`)
  }

  if (search_q !== undefined) {
    conditions.push(`todo LIKE '%${search_q}%'`)
  }

  if (conditions.length > 0) {
    query += ` WHERE ` + conditions.join(' AND ')
  }

  const todos = await db.all(query)
  response.send(todos)
})

/*
API 2
GET /todos/:todoId/
*/
app.get('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const query = `SELECT * FROM todo WHERE id = ${todoId};`
  const todo = await db.get(query)
  response.send(todo)
})

/*
API 3
POST /todos/
*/
app.post('/todos/', async (request, response) => {
  const {id, todo, priority, status} = request.body

  if (!validPriorities.includes(priority)) {
    response.status(400).send('Invalid Todo Priority')
    return
  }
  if (!validStatuses.includes(status)) {
    response.status(400).send('Invalid Todo Status')
    return
  }

  const query = `
    INSERT INTO todo (id, todo, priority, status)
    VALUES (${id}, '${todo}', '${priority}', '${status}');
  `

  await db.run(query)
  response.send('Todo Successfully Added')
})

/*
API 4
PUT /todos/:todoId/
*/
app.put('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const {status, priority, todo} = request.body

  if (status !== undefined) {
    if (!validStatuses.includes(status)) {
      response.status(400).send('Invalid Todo Status')
      return
    }
    await db.run(`UPDATE todo SET status='${status}' WHERE id=${todoId};`)
    response.send('Status Updated')
  } else if (priority !== undefined) {
    if (!validPriorities.includes(priority)) {
      response.status(400).send('Invalid Todo Priority')
      return
    }
    await db.run(`UPDATE todo SET priority='${priority}' WHERE id=${todoId};`)
    response.send('Priority Updated')
  } else if (todo !== undefined) {
    await db.run(`UPDATE todo SET todo='${todo}' WHERE id=${todoId};`)
    response.send('Todo Updated')
  }
})

/*
API 5
DELETE /todos/:todoId/
*/
app.delete('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  await db.run(`DELETE FROM todo WHERE id=${todoId};`)
  response.send('Todo Deleted')
})

module.exports = app
