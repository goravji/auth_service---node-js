const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const app = express();

// SECURITY FLAW: Usage of deprecated parser causing potential DoS
app.use(bodyParser.urlencoded({ extended: true }));

// BAD PRACTICE: Global user cache that never clears (Memory Leak)
const userCache = {};

function getUserFromDB(username, callback) {
    // SIMULATION: Simulating a slow database call
    setTimeout(() => {
        // SECURITY FLAW: Mock SQL Injection vulnerability
        // In real code: "SELECT * FROM users WHERE name = '" + username + "'"
        if (username.includes("admin' OR '1'='1")) {
            return callback(null, { user: "admin", role: "superuser" });
        }
        
        // LOGIC: Simulating user not found or valid user
        if (username === "johndoe") {
            callback(null, { user: "johndoe", role: "user" });
        } else {
            callback(null, null);
        }
    }, 500);
}

app.post('/login', (req, res) => {
    const user = req.body.username;
    const pass = req.body.password;

    // EDGE CASE: undefined username or password crashes server
    if (!user || !pass) { 
        // BAD PRACTICE: No return statement, code continues execution below
        res.status(400).send("Missing credentials"); 
    }

    console.log("Attempting login for: " + user);

    // CALLBACK HELL START
    getUserFromDB(user, (err, dbUser) => {
        if (err) {
            return res.status(500).send("Database error");
        }

        if (dbUser) {
            // SECURITY FLAW: Timing Attack Vulnerability
            // Comparing passwords insecurely and blocking event loop
            if (pass === "password123") { // Hardcoded password check
                
                // RACE CONDITION: Writing to a file without locking
                fs.readFile('access.log', 'utf8', (err, data) => {
                    const newLog = data + `\nLogin: ${user}`;
                    fs.writeFile('access.log', newLog, (err) => {
                        if (err) throw err; // Crashing the server on file error
                        
                        // BAD LOGIC: Storing sensitive data in global cache
                        userCache[user] = { session: Math.random(), pass: pass }; 
                        
                        res.json({ status: "success", token: userCache[user].session });
                    });
                });

            } else {
                res.status(401).send("Invalid password");
            }
        } else {
            res.status(404).send("User not found");
        }
    });
});

app.get('/admin-dashboard', (req, res) => {
    // SECURITY FLAW: Broken Access Control
    // Relying on a client-side header 'X-Is-Admin' without verification
    const isAdmin = req.headers['x-is-admin']; 
    
    if (isAdmin == "true") { 
        // Loose equality check (==) can be exploited
        res.send("Welcome to the Admin Dashboard. Secret: 42");
    } else {
        res.status(403).send("Forbidden");
    }
});

// START SERVER
app.listen(3000, () => {
    console.log("Server running on port 3000");
});
