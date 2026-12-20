let authMode = 'register';
let googleButtonReady = false;

function showAuthError(message) {
    document.getElementById('auth-message').textContent = message;
}

function renderGoogleButton() {
    if (!googleButtonReady || !window.google || !google.accounts || !google.accounts.id) return;
    document.getElementById('google-button').innerHTML = '';
    google.accounts.id.renderButton(document.getElementById('google-button'), {
        type: 'standard',
        size: 'large',
        theme: 'outline',
        shape: 'pill',
        text: authMode === 'register' ? 'signup_with' : 'signin_with',
        locale: 'uz'
    });
}

function setAuthMode(mode) {
    authMode = mode;
    document.getElementById('register-choice').classList.toggle('active', mode === 'register');
    document.getElementById('login-choice').classList.toggle('active', mode === 'login');
    showAuthError('');
    renderGoogleButton();
}

async function handleGoogleCredential(response) {
    showAuthError('');
    try {
        let result = await fetch('/api/' + authMode, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ credential: response.credential })
        });
        let data = await result.json();
        if (!result.ok) throw new Error(data.error || 'Google orqali tasdiqlash amalga oshmadi.');
        window.location.replace('/app');
    } catch (error) {
        showAuthError(error.message);
    }
}

document.getElementById('register-choice').addEventListener('click', function () {
    setAuthMode('register');
});
document.getElementById('login-choice').addEventListener('click', function () {
    setAuthMode('login');
});

window.addEventListener('load', function () {
    if (!window.MAZZA_GOOGLE_CLIENT_ID) {
        showAuthError('Google Client ID sozlanmagan.');
        return;
    }
    if (!window.google || !google.accounts || !google.accounts.id) {
        showAuthError('Google kirish xizmati yuklanmadi. Sahifani yangilang.');
        return;
    }

    google.accounts.id.initialize({
        client_id: window.MAZZA_GOOGLE_CLIENT_ID,
        callback: handleGoogleCredential
    });
    googleButtonReady = true;
    renderGoogleButton();
});
