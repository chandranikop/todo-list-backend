const express = require("express");
const app = express();
app.use(express.json());
const cors = require("cors");
app.use(cors());
const PORT = 5000;

const pool = require("./config/db");

app.get("/", (req, res) => {
    res.send("Server Berjalan");
});

app.get("/tasks", async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT * FROM tasks ORDER BY created_at DESC");
        res.json(rows);
    } catch (error) {
        console.error("Database error:", error);
        res.status(500).json({ message: "Gagal mengambil data", error: error.message });
    }
});

app.post("/tasks", async (req, res) => {
    try {
        const { title } = req.body;

        if (!title || title.trim() === "") {
            return res.status(400).json({ message: "Title tidak boleh kosong" });
        }

        const [result] = await pool.query("INSERT INTO tasks (title, is_completed) VALUES (?, ?)", [title, false]);

        res.status(201).json({
            id: result.insertId,
            title,
            is_completed: false,
        });
    } catch (error) {
        console.error("Database error:", error);
        res.status(500).json({
            message: "Gagal konek ke databse",
            error: error.message,
        });
    }
});

app.put("/tasks/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { title, is_completed } = req.body;

        // Cek task dahulu ada atau tidak
        const [existing] = await pool.query("SELECT * FROM tasks WHERE id = ?", [id]);
        if (existing.length === 0) {
            return res.status(404).json({ message: "Task tidak ditemukan" });
        }

        // Kalau title/is_completed tidak dikirim, pakai nilai yang lama
        const updateTitle = title !== undefined ? title : existing[0].title;
        const updateStatus = is_completed !== undefined ? is_completed : existing[0].is_completed;

        await pool.query("UPDATE tasks SET title = ?, is_completed = ? WHERE id = ?", [updateTitle, updateStatus, id]);

        const [updated] = await pool.query("SELECT * FROM tasks WHERE id = ?", [id]);
        res.json(updated[0]);
    } catch (error) {
        console.error("Database error:", error);
        res.status(500).json({ message: "Gagal update task", error: error.message });
    }
});

app.delete("/tasks/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const [existing] = await pool.query("SELECT * FROM tasks WHERE id = ?", [id]);
        if (existing.length === 0) {
            return res.status(404).json({ message: "Task tidak ditemukan" });
        }

        await pool.query("DELETE FROM tasks WHERE id = ?", [id]);
        res.json({ message: "Task berhasil dihapus", id });
    } catch (error) {
        console.error("Database error:", error);
        res.status(500).json({ message: "Gagal menghapus task", error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server sudah hidup dan berjalan di http://localhost:${PORT}`);
});
