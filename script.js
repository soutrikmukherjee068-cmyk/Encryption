// --- Configuration & State ---
const SYSTEM_KEY = "BinaryVault_Secure_Key_2024"; // The "Secret" only this app knows
let currentUser = null;
let historyData = JSON.parse(localStorage.getItem('binaryHistory')) || [];

// --- DOM Elements ---
const inputText = document.getElementById('inputText');
const outputBinary = document.getElementById('outputBinary');
const authBtn = document.getElementById('authBtn');
const userProfile = document.getElementById('userProfile');
const historyBtn = document.getElementById('historyBtn');
const loginModal = document.getElementById('loginModal');
const historySection = document.getElementById('historySection');
const historyList = document.getElementById('historyList');
const userNameDisplay = document.getElementById('userName');

// --- Event Listeners ---
inputText.addEventListener('input', () => {
    document.getElementById('charCount').innerText = `${inputText.value.length} chars`;
});

authBtn.addEventListener('click', toggleLogin);
historyBtn.addEventListener('click', toggleHistory);

// --- Core Logic: Custom Encryption ---

/**
 * Converts text to binary, then applies XOR encryption with SYSTEM_KEY.
 * This ensures the output is not standard binary.
 */
function encryptToSecureBinary(text) {
    if (!text) return "";
    
    // 1. Convert Text to Binary (8 bits per character)
    let binary = "";
    for (let i = 0; i < text.length; i++) {
        binary += text[i].charCodeAt(0).toString(2).padStart(8, '0');
    }

    // 2. Apply XOR Encryption Layer
    // We XOR each bit with a key bit (0 or 1) derived from SYSTEM_KEY
    let encrypted = "";
    for (let i = 0; i < binary.length; i++) {
        let bit = parseInt(binary[i]);
        // Get a key bit (0 or 1) from the key string
        let keyChar = SYSTEM_KEY.charCodeAt(i % SYSTEM_KEY.length);
        let keyBit = keyChar % 2; // Get 0 or 1 from the key character
        
        // XOR operation
        let encryptedBit = bit ^ keyBit;
        encrypted += encryptedBit;
    }
    
    return encrypted;
}

/**
 * Reverses the encryption process.
 * 1. XORs the input with the key.
 * 2. Converts the resulting binary back to text.
 */
function decryptFromSecureBinary(encryptedInput) {
    if (!encryptedInput) return "";
    
    // 1. Reverse XOR Encryption
    let decryptedBinary = "";
    for (let i = 0; i < encryptedInput.length; i++) {
        let encryptedBit = parseInt(encryptedInput[i]);
        let keyChar = SYSTEM_KEY.charCodeAt(i % SYSTEM_KEY.length);
        let keyBit = keyChar % 2; // Get 0 or 1 from the key character
        
        // XOR operation (XOR is its own inverse)
        let originalBit = encryptedBit ^ keyBit;
        decryptedBinary += originalBit;
    }

    // 2. Convert Binary to Text
    // We need to process 8 bits at a time
    let text = "";
    for (let i = 0; i < decryptedBinary.length; i += 8) {
        let byte = decryptedBinary.substr(i, 8);
        if (byte.length === 8) {
            text += String.fromCharCode(parseInt(byte, 2));
        }
    }
    
    return text;
}

// --- UI Functions ---

function convertToBinary() {
    const text = inputText.value;
    if (!text) {
        showToast("Please enter a message first!", "error");
        return;
    }
    
    const encrypted = encryptToSecureBinary(text);
    outputBinary.value = encrypted;
    document.getElementById('binaryCount').innerText = `${encrypted.length} bits`;
    
    // Auto-save to history if logged in
    if (currentUser) {
        saveToHistory();
    }
}

function convertToText() {
    const encrypted = outputBinary.value;
    if (!encrypted) {
        showToast("Please enter encrypted binary first!", "error");
        return;
    }
    
    // Validate input (should only contain 0s and 1s)
    if (!/^[01]+$/.test(encrypted)) {
        showToast("Invalid input! Only 0s and 1s allowed.", "error");
        return;
    }
    
    // Check if length is divisible by 8 (valid binary)
    if (encrypted.length % 8 !== 0) {
        showToast("Invalid binary length! Must be divisible by 8.", "error");
        return;
    }

    const text = decryptFromSecureBinary(encrypted);
    inputText.value = text;
    document.getElementById('charCount').innerText = `${text.length} chars`;
}

function clearFields() {
    inputText.value = "";
    outputBinary.value = "";
    document.getElementById('charCount').innerText = "0 chars";
    document.getElementById('binaryCount').innerText = "0 bits";
}

function copyToClipboard() {
    if (!outputBinary.value) return;
    
    outputBinary.select();
    document.execCommand('copy');
    
    showToast("Encrypted code copied to clipboard!", "success");
}

// --- Authentication (Mock) ---

function toggleLogin() {
    if (loginModal.classList.contains('hidden')) {
        loginModal.classList.remove('hidden');
    } else {
        loginModal.classList.add('hidden');
    }
}

function mockLogin(provider) {
    // Simulate API delay
    const btn = event.currentTarget;
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Connecting...';
    
    setTimeout(() => {
        currentUser = {
            name: provider === 'Google' ? 'Google User' : 'Email User',
            email: 'user@example.com',
            provider: provider
        };
        
        // Update UI
        authBtn.classList.add('hidden');
        userProfile.classList.remove('hidden');
        historyBtn.classList.remove('hidden');
        userNameDisplay.innerText = currentUser.name;
        
        toggleLogin();
        showToast(`Welcome back, ${currentUser.name}!`, "success");
        
        // Restore history
        renderHistory();
    }, 1000);
}

function logout() {
    currentUser = null;
    authBtn.classList.remove('hidden');
    userProfile.classList.add('hidden');
    historyBtn.classList.add('hidden');
    historySection.classList.add('hidden');
    showToast("Logged out successfully", "success");
}

// --- History Management ---

function saveToHistory() {
    if (!currentUser) {
        showToast("Please sign in to save history!", "error");
        toggleLogin();
        return;
    }
    
    const originalText = inputText.value;
    const encryptedText = outputBinary.value;
    
    if (!encryptedText) return;
    
    const entry = {
        id: Date.now(),
        original: originalText,
        encrypted: encryptedText,
        date: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString()
    };
    
    historyData.unshift(entry); // Add to beginning
    localStorage.setItem('binaryHistory', JSON.stringify(historyData));
    
    showToast("Saved to history!", "success");
    renderHistory();
}

function renderHistory() {
    historyList.innerHTML = "";
    
    if (historyData.length === 0) {
        historyList.innerHTML = `<div class="col-span-2 text-center text-gray-500 py-8">No history found.</div>`;
        return;
    }
    
    historyData.forEach(item => {
        const card = document.createElement('div');
        card.className = "bg-gray-800/50 border border-gray-700 p-4 rounded-xl hover:bg-gray-800 transition group";
        card.innerHTML = `
            <div class="flex justify-between items-start mb-2">
                <span class="text-xs text-primary font-mono">${item.date}</span>
                <button onclick="restoreHistory(${item.id})" class="text-gray-400 hover:text-white transition" title="Restore">
                    <i class="fa-solid fa-rotate-right"></i>
                </button>
            </div>
            <div class="text-sm text-gray-300 mb-2 truncate" title="${item.original}">
                <span class="text-gray-500 text-xs">Original:</span> ${item.original}
            </div>
            <div class="text-xs font-mono text-secondary break-all bg-gray-900 p-2 rounded border border-gray-700">
                ${item.encrypted}
            </div>
        `;
        historyList.appendChild(card);
    });
}

function restoreHistory(id) {
    const item = historyData.find(i => i.id === id);
    if (item) {
        inputText.value = item.original;
        outputBinary.value = item.encrypted;
        document.getElementById('charCount').innerText = `${item.original.length} chars`;
        document.getElementById('binaryCount').innerText = `${item.encrypted.length} bits`;
        showToast("Restored to input fields", "success");
    }
}

function toggleHistory() {
    if (!currentUser) {
        showToast("Please sign in to view history!", "error");
        toggleLogin();
        return;
    }
    
    if (historySection.classList.contains('hidden')) {
        renderHistory();
        historySection.classList.remove('hidden');
        historySection.scrollIntoView({ behavior: 'smooth' });
    } else {
        historySection.classList.add('hidden');
    }
}

// --- Utilities ---

function showToast(message, type = "success") {
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toastMsg');
    
    toastMsg.innerText = message;
    
    // Change color based on type
    if (type === "error") {
        toast.classList.add('border-red-500', 'bg-red-900/20');
        toast.classList.remove('border-green-500', 'bg-green-900/20');
    } else {
        toast.classList.add('border-green-500', 'bg-green-900/20');
        toast.classList.remove('border-red-500', 'bg-red-900/20');
    }
    
    toast.classList.remove('translate-y-20', 'opacity-0');
    
    setTimeout(() => {
        toast.classList.add('translate-y-20', 'opacity-0');
    }, 3000);
}