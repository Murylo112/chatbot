document.addEventListener('DOMContentLoaded', () => {
    // ... (outras variáveis como antes)
    const apiKeyInput = document.getElementById('apiKey');
    const toggleAI = document.getElementById('toggleAI');
    const saveButton = document.getElementById('saveButton');

    // Carrega as configurações salvas
    chrome.storage.sync.get(['message', 'interval', 'messagesActive', 'volumeActive', 'apiKey', 'aiActive'], (data) => {
        // ... (carregamento dos outros campos)
        apiKeyInput.value = data.apiKey || '';
        toggleAI.checked = !!data.aiActive;
    });

    // Salva as configurações ao clicar no botão
    saveButton.addEventListener('click', () => {
        // ... (outras variáveis)
        const apiKey = apiKeyInput.value;
        const aiActive = toggleAI.checked;

        if (aiActive && !apiKey) {
            alert('Por favor, insira uma chave de API para ativar a função de IA.');
            return;
        }

        chrome.storage.sync.set({ message, interval, messagesActive, volumeActive, apiKey, aiActive }, () => {
            alert('Configurações salvas!');
            // Envia mensagem para content.js para aplicar as mudanças
            chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                if (tabs[0] && tabs[0].url.includes('kick.com')) {
                    chrome.tabs.sendMessage(tabs[0].id, { action: 'updateSettings' });
                }
            });
        });
    });
});```

### Passo 4: Modificar `content.js` (A Lógica Principal)

Esta é a maior mudança. Adicionaremos a capacidade de ler o chat e chamar a API.

```javascript
let messageIntervalId = null;
let volumeIntervalId = null;
let chatObserver = null;

// ... (funções sendMessage e setVolume permanecem as mesmas) ...

// Função para chamar a API do Gemini
async function getAIResponse(question, apiKey) {
    const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`;

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: question
                    }]
                }]
            })
        });

        if (!response.ok) {
            throw new Error(`Erro na API: ${response.statusText}`);
        }

        const data = await response.json();
        // Navega na estrutura da resposta para pegar o texto
        return data.candidates[0].content.parts[0].text;
    } catch (error) {
        console.error('Erro ao contatar a API do Gemini:', error);
        return 'Desculpe, não consegui processar sua pergunta no momento.';
    }
}


// Função para observar o chat por novos comandos
function observeChat(settings) {
    if (chatObserver) {
        chatObserver.disconnect(); // Para o observador anterior se houver
    }

    if (!settings.aiActive || !settings.apiKey) {
        return; // Não faz nada se a IA não estiver ativa
    }

    // ATENÇÃO: Este seletor pode mudar se a Kick atualizar o site!
    const chatContainer = document.querySelector('.chat-history-list');

    if (!chatContainer) {
        console.warn('Container do chat não encontrado. A função de IA não funcionará.');
        return;
    }

    chatObserver = new MutationObserver(mutations => {
        for (const mutation of mutations) {
            mutation.addedNodes.forEach(node => {
                // Verifica se o nó adicionado é uma mensagem de chat
                if (node.nodeType === Node.ELEMENT_NODE) {
                    const messageElement = node.querySelector('.chat-message-content'); // Seletor do texto da mensagem
                    if (messageElement && messageElement.textContent.startsWith('!ask ')) {
                        const question = messageElement.textContent.substring(5).trim();
                        console.log(`Pergunta para IA detectada: "${question}"`);

                        getAIResponse(question, settings.apiKey).then(answer => {
                            sendMessage(answer);
                        });
                    }
                }
            });
        }
    });

    chatObserver.observe(chatContainer, { childList: true });
    console.log('Observador de chat para IA ativado.');
}


// Função principal que lê as configurações
function applySettings() {
    // Limpa intervalos anteriores
    clearInterval(messageIntervalId);
    clearInterval(volumeIntervalId);
    if (chatObserver) chatObserver.disconnect();

    chrome.storage.sync.get(['message', 'interval', 'messagesActive', 'volumeActive', 'apiKey', 'aiActive'], (data) => {
        // Lógica de mensagens automáticas (como antes)
        if (data.messagesActive && data.message && data.interval) {
            // ...
        }

        // Lógica do volume (como antes)
        if (data.volumeActive) {
            // ...
        }

        // Nova lógica para a IA
        if (data.aiActive && data.apiKey) {
            observeChat({ aiActive: data.aiActive, apiKey: data.apiKey });
        }
    });
}

// Ouve por mensagens do popup.js
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'updateSettings') {
        applySettings();
    }
});

// Inicia a aplicação das configurações
applySettings();