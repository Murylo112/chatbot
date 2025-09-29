document.addEventListener('DOMContentLoaded', () => {
    const messageInput = document.getElementById('message');
    const intervalInput = document.getElementById('interval');
    const toggleMessages = document.getElementById('toggleMessages');
    const toggleVolume = document.getElementById('toggleVolume');
    const saveButton = document.getElementById('saveButton');

    // Carrega as configurações salvas
    chrome.storage.sync.get(['message', 'interval', 'messagesActive', 'volumeActive'], (data) => {
        messageInput.value = data.message || '';
        intervalInput.value = data.interval || 60;
        toggleMessages.checked = !!data.messagesActive;
        toggleVolume.checked = !!data.volumeActive;
    });

    // Salva as configurações ao clicar no botão
    saveButton.addEventListener('click', () => {
        const message = messageInput.value;
        const interval = parseInt(intervalInput.value, 10);
        const messagesActive = toggleMessages.checked;
        const volumeActive = toggleVolume.checked;

        chrome.storage.sync.set({ message, interval, messagesActive, volumeActive }, () => {
            alert('Configurações salvas!');
            // Envia uma mensagem para a aba ativa para aplicar as mudanças imediatamente
            chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                if (tabs[0] && tabs[0].url.includes('kick.com')) {
                    chrome.tabs.sendMessage(tabs[0].id, { action: 'updateSettings' });
                }
            });
        });
    });
});