document.addEventListener('DOMContentLoaded', () => {
    loadData();

    document.getElementById('registerForm').addEventListener('submit', handleRegister);
    document.getElementById('settingsForm').addEventListener('submit', handleSaveSettings);
    document.getElementById('drawBtn').addEventListener('click', handleDraw);
    document.getElementById('refreshBtn').addEventListener('click', loadData);
});

async function loadData() {
    try {
        const response = await fetch('/api/data');
        const data = await response.json();
        
        // Atualizar configurações
        if (data.validWords) {
            document.getElementById('validWord1').value = data.validWords[0] || '';
            document.getElementById('validWord2').value = data.validWords[1] || '';
            document.getElementById('validWord3').value = data.validWords[2] || '';
        }

        // Atualizar lista
        const tbody = document.getElementById('participantList');
        tbody.innerHTML = '';
        
        data.participants.forEach(p => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">${escapeHTML(p.name)}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${escapeHTML(p.email)}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${escapeHTML(p.words.join(', '))}</td>
                <td class="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                    <button onclick="deleteParticipant(${p.id})" class="text-red-500 hover:text-red-700 transition" title="Remover Inscrição">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });

        document.getElementById('participantCount').innerText = data.participants.length;

        // Atualizar último ganhador se houver
        if (data.lastWinner) {
            showWinner(data.lastWinner, false);
        }

    } catch (error) {
        console.error('Erro ao carregar dados:', error);
        showToast('Erro ao carregar dados.', 'error');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    
    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const word1 = document.getElementById('word1').value;
    const word2 = document.getElementById('word2').value;
    const word3 = document.getElementById('word3').value;

    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, words: [word1, word2, word3] })
        });
        
        const result = await response.json();
        if (result.success) {
            showToast('Inscrito com sucesso!');
            document.getElementById('registerForm').reset();
            loadData(); // Atualiza a lista
        }
    } catch (error) {
        console.error('Erro ao registrar:', error);
        showToast('Erro ao registrar participante.', 'error');
    }
}

async function deleteParticipant(id) {
    if (!confirm('Deseja realmente remover esta inscrição?')) return;
    try {
        const response = await fetch(`/api/participants/${id}`, { method: 'DELETE' });
        const result = await response.json();
        if (result.success) {
            showToast('Inscrição removida com sucesso!');
            loadData();
        }
    } catch (error) {
        console.error('Erro ao remover inscrição:', error);
        showToast('Erro ao remover inscrição.', 'error');
    }
}

async function handleSaveSettings(e) {
    e.preventDefault();
    
    const word1 = document.getElementById('validWord1').value;
    const word2 = document.getElementById('validWord2').value;
    const word3 = document.getElementById('validWord3').value;

    try {
        const response = await fetch('/api/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ validWords: [word1, word2, word3] })
        });
        
        const result = await response.json();
        if (result.success) {
            showToast('Palavras válidas salvas!');
            document.getElementById('settingsForm').reset();
        }
    } catch (error) {
        console.error('Erro ao salvar config:', error);
        showToast('Erro ao salvar palavras válidas.', 'error');
    }
}

async function handleDraw() {
    const btn = document.getElementById('drawBtn');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i> SORTEANDO...';

    // Simular um pequeno tempo de suspense
    setTimeout(async () => {
        try {
            const response = await fetch('/api/draw', { method: 'POST' });
            const result = await response.json();
            
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-trophy mr-2"></i> SORTEAR AGORA';

            const resultArea = document.getElementById('drawResultArea');
            resultArea.classList.remove('hidden');

            if (result.success) {
                showWinner(result.winner, true);
            } else {
                resultArea.innerHTML = `
                    <div class="p-6 bg-red-100 border border-red-400 text-red-700 rounded-lg shadow-inner">
                        <h3 class="text-xl font-bold mb-2"><i class="fa-solid fa-circle-xmark mr-2"></i>Sorteio Anulado</h3>
                        <p>${escapeHTML(result.error)}</p>
                    </div>
                `;
            }
        } catch (error) {
            console.error('Erro ao realizar sorteio:', error);
            showToast('Erro ao realizar sorteio.', 'error');
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-trophy mr-2"></i> SORTEAR AGORA';
        }
    }, 1000);
}

function showWinner(winner, animate) {
    const resultArea = document.getElementById('drawResultArea');
    resultArea.classList.remove('hidden');
    
    const content = `
        <div class="p-6 bg-green-100 border border-green-400 text-green-800 rounded-lg shadow-inner relative ${animate ? 'animate-bounce' : ''}">
            <button onclick="clearWinner()" class="absolute top-2 right-2 text-green-600 hover:text-green-800 transition" title="Limpar Resultado">
                <i class="fa-solid fa-xmark text-xl"></i>
            </button>
            <h3 class="text-xl font-bold mb-2"><i class="fa-solid fa-crown mr-2 text-yellow-500"></i> O Vencedor É!</h3>
            <p class="text-3xl font-extrabold my-4 text-green-700">${escapeHTML(winner.name)}</p>
            <p class="text-sm">E-mail: ${escapeHTML(winner.email)}</p>
            <p class="text-sm mt-2 text-green-600 font-medium">Palavras informadas: ${escapeHTML(winner.words.join(', '))}</p>
        </div>
    `;
    
    resultArea.innerHTML = content;
    
    if (animate) {
        setTimeout(() => {
            resultArea.firstElementChild.classList.remove('animate-bounce');
        }, 3000);
    }
}

async function clearWinner() {
    if (!confirm('Deseja limpar o último sorteado?')) return;
    try {
        const response = await fetch('/api/clear-winner', { method: 'POST' });
        const result = await response.json();
        if (result.success) {
            document.getElementById('drawResultArea').classList.add('hidden');
            document.getElementById('drawResultArea').innerHTML = '';
            showToast('Último sorteado removido.');
        }
    } catch (error) {
        console.error('Erro ao limpar ganhador:', error);
        showToast('Erro ao limpar ganhador.', 'error');
    }
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.innerText = message;
    
    if (type === 'error') {
        toast.classList.replace('bg-gray-800', 'bg-red-600');
    } else {
        toast.classList.replace('bg-red-600', 'bg-gray-800');
    }
    
    toast.classList.remove('opacity-0', 'pointer-events-none');
    
    setTimeout(() => {
        toast.classList.add('opacity-0', 'pointer-events-none');
    }, 3000);
}

function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}
