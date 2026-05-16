const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const dataFile = path.join(__dirname, 'data.json');

function readData() {
    if (!fs.existsSync(dataFile)) {
        fs.writeFileSync(dataFile, JSON.stringify({ validWords: ["", "", ""], participants: [], lastWinner: null }));
    }
    return JSON.parse(fs.readFileSync(dataFile, 'utf8'));
}

function writeData(data) {
    fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}

app.get('/api/data', (req, res) => {
    const data = readData();
    const safeData = {
        ...data,
        validWords: ["", "", ""],
        participants: data.participants.map(p => ({
            ...p,
            words: ["***", "***", "***"]
        }))
    };
    if (safeData.lastWinner) {
        safeData.lastWinner.words = ["***", "***", "***"];
    }
    res.json(safeData);
});

app.post('/api/settings', (req, res) => {
    const data = readData();
    const newWords = req.body.validWords || ["", "", ""];
    data.validWords = newWords.map((w, index) => w.trim() === "" ? data.validWords[index] : w);
    writeData(data);
    res.json({ success: true });
});

app.post('/api/register', (req, res) => {
    const data = readData();
    const newParticipant = {
        id: Date.now(),
        name: req.body.name,
        email: req.body.email,
        words: req.body.words || ["", "", ""],
        timestamp: new Date().toISOString()
    };
    data.participants.push(newParticipant);
    writeData(data);
    res.json({ success: true, participant: newParticipant });
});

app.post('/api/draw', (req, res) => {
    const data = readData();
    if (data.participants.length === 0) {
        return res.status(400).json({ success: false, error: 'Nenhum inscrito para sortear.' });
    }

    // Sortear um participante aleatório
    const randomIndex = Math.floor(Math.random() * data.participants.length);
    const drawn = data.participants[randomIndex];

    // Normalizar palavras para comparação (minúsculas, sem acentos e sem espaços extras)
    const normalizeWord = w => w.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const validWords = data.validWords.map(normalizeWord).filter(w => w !== '');
    const participantWords = drawn.words.map(normalizeWord).filter(w => w !== '');

    let isValid = true;
    
    // Se o admin configurou palavras válidas, verificamos se o participante as informou
    if (validWords.length > 0) {
        for (let word of validWords) {
            if (!participantWords.includes(word)) {
                isValid = false;
                break;
            }
        }
    }

    if (!isValid) {
        return res.json({ 
            success: false, 
            error: `O sorteado foi ${drawn.name}, mas as palavras informadas estão incorretas! O sorteio foi anulado, realize um novo sorteio.`,
            drawn
        });
    }

    data.lastWinner = drawn;
    writeData(data);
    res.json({ success: true, winner: drawn });
});

app.post('/api/clear-winner', (req, res) => {
    const data = readData();
    data.lastWinner = null;
    writeData(data);
    res.json({ success: true });
});

app.delete('/api/participants/:id', (req, res) => {
    const data = readData();
    const idToRemove = parseInt(req.params.id, 10);
    data.participants = data.participants.filter(p => p.id !== idToRemove);
    writeData(data);
    res.json({ success: true });
});

app.post('/api/clear-participants', (req, res) => {
    const data = readData();
    data.participants = [];
    writeData(data);
    res.json({ success: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
});
