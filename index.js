const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'users.json');

app.use(express.json());

function readUsers() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return [];
    }
    const data = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading users.json:', error);
    return [];
  }
}

function writeUsers(users) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(users, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('Error writing users.json:', error);
    return false;
  }
}

function getNextId(users) {
  if (users.length === 0) return 1;
  return Math.max(...users.map(u => u.id)) + 1;
}

app.get('/users', (req, res) => {
  const users = readUsers();
  res.json(users);
});

app.get('/users/search', (req, res) => {
  const { name } = req.query;

  if (!name) {
    return res.status(400).json({ error: 'Query parameter "name" is required' });
  }

  const users = readUsers();
  const keyword = name.toLowerCase();
  const results = users.filter(user =>
    user.name.toLowerCase().includes(keyword)
  );

  res.json(results);
});

app.post('/users', (req, res) => {
  const { name, age } = req.body;

  if (!name || !age) {
    return res.status(400).json({ error: 'Name and age are required' });
  }

  if (typeof name !== 'string' || typeof age !== 'number') {
    return res.status(400).json({ error: 'Invalid input: name must be a string and age must be a number' });
  }

  const users = readUsers();
  const newUser = {
    id: getNextId(users),
    name,
    age
  };

  users.push(newUser);

  if (!writeUsers(users)) {
    return res.status(500).json({ error: 'Failed to save user' });
  }

  res.status(201).json(newUser);
});

app.put('/users/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const { name, age } = req.body;

  if (isNaN(id)) {
    return res.status(400).json({ error: 'Invalid user ID' });
  }

  if (!name && !age) {
    return res.status(400).json({ error: 'At least one field (name or age) is required' });
  }

  if (name && typeof name !== 'string') {
    return res.status(400).json({ error: 'Name must be a string' });
  }

  if (age && typeof age !== 'number') {
    return res.status(400).json({ error: 'Age must be a number' });
  }

  const users = readUsers();
  const userIndex = users.findIndex(u => u.id === id);

  if (userIndex === -1) {
    return res.status(404).json({ error: 'User not found' });
  }

  if (name) users[userIndex].name = name;
  if (age) users[userIndex].age = age;

  if (!writeUsers(users)) {
    return res.status(500).json({ error: 'Failed to update user' });
  }

  res.json(users[userIndex]);
});

app.delete('/users/:id', (req, res) => {
  const id = parseInt(req.params.id);

  if (isNaN(id)) {
    return res.status(400).json({ error: 'Invalid user ID' });
  }

  const users = readUsers();
  const userIndex = users.findIndex(u => u.id === id);

  if (userIndex === -1) {
    return res.status(404).json({ error: 'User not found' });
  }

  users.splice(userIndex, 1);

  if (!writeUsers(users)) {
    return res.status(500).json({ error: 'Failed to delete user' });
  }

  res.json({ message: 'User deleted successfully' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
