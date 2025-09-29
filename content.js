let messageIntervalId = null;
let volumeIntervalId = null;

// Função para enviar a mensagem
function sendMessage(message) {
    try {
        const chatInput = document.querySelector('.chat-input-tray form textarea');
        if (!chatInput) return;

        chatInput.value = message;
        // Simula a digitação para que a plataforma reconheça a entrada
        chatInput.dispatchEvent(new Event('input', { bubbles: true }));

        // Atraso para garantir que o botão de enviar esteja habilitado
        setTimeout(() => {
            const sendButton = document.querySelector('.chat-input-tray form button[type="submit"]');
            if (sendButton && !sendButton.disabled) {
                sendButton.click();
            }
        }, 100);
    } catch (error) {
        console.error('Erro ao enviar mensagem:', error);
    }
}

// Função para ajustar o volume
function setVolume() {
    try {
        const videoElement = document.querySelector('video');
        if (videoElement && videoElement.volume !== 0.01) {
            videoElement.volume = 0.01;
            videoElement.muted = false; // Garante que não esteja mudo
        }
    } catch (error) {
        console.error('Erro ao ajustar volume:', error);
    }
}

// Função principal que lê as configurações e ativa/desativa as tarefas
function applySettings() {
    // Limpa intervalos anteriores para evitar duplicação
    clearInterval(messageIntervalId);
    clearInterval(volumeIntervalId);

    chrome.storage.sync.get(['message', 'interval', 'messagesActive', 'volumeActive'], (data) => {
        if (data.messagesActive && data.message && data.interval) {
            const intervalSeconds = data.interval * 1000;
            // Envia a primeira mensagem imediatamente e depois repete
            sendMessage(data.message);
            messageIntervalId = setInterval(() => sendMessage(data.message), intervalSeconds);
        }

        if (data.volumeActive) {
            volumeIntervalId = setInterval(setVolume, 2000); // Verifica o volume a cada 2 segundos
        }
    });
}

// Ouve por mensagens do popup.js para atualizar em tempo real
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'updateSettings') {
        applySettings();
    }
});

// Inicia a aplicação das configurações quando a página carrega
applySettings();