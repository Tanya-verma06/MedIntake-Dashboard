import { auth, createUserWithEmailAndPassword, signInWithEmailAndPassword, setPersistence, browserLocalPersistence, onAuthStateChanged, sendPasswordResetEmail } from './firebase-config.js';

// DOM Elements
const authForm = document.getElementById('auth-form');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const togglePasswordBtn = document.getElementById('toggle-password');
const submitBtn = document.getElementById('submit-btn');
const forgotPasswordBtn = document.getElementById('forgot-password');

// Toggle Password Visibility
if (togglePasswordBtn) {
    togglePasswordBtn.addEventListener('click', () => {
        const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passwordInput.setAttribute('type', type);
        togglePasswordBtn.innerHTML = type === 'password' ? '<i class="fa-solid fa-eye"></i>' : '<i class="fa-solid fa-eye-slash"></i>';
    });
}

// Redirect logged in users to Dashboard
if (auth) {
    onAuthStateChanged(auth, (user) => {
        if (user && (window.location.pathname.includes('login.html') || window.location.pathname.includes('signup.html'))) {
            window.location.href = 'index.html';
        }
    });
}

// Handle Form Submission
if (authForm) {
    authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        if (!auth) {
            showToast('Firebase config missing. Please set up firebase-config.js', 'error');
            return;
        }

        const email = emailInput.value;
        const password = passwordInput.value;
        const isLogin = authForm.getAttribute('data-mode') === 'login';

        if (!email || !password) {
            showToast('Please fill in all fields', 'error');
            return;
        }
        
        if (!isLogin && password.length < 6) {
            showToast('Password must be at least 6 characters', 'error');
            return;
        }

        setLoading(true);

        try {
            await setPersistence(auth, browserLocalPersistence);
            
            if (isLogin) {
                await signInWithEmailAndPassword(auth, email, password);
                showToast('Login successful! Redirecting...', 'success');
            } else {
                await createUserWithEmailAndPassword(auth, email, password);
                showToast('Account created successfully! Redirecting...', 'success');
            }
            // onAuthStateChanged will handle the redirect
        } catch (error) {
            console.error(error);
            handleAuthError(error);
            setLoading(false);
        }
    });
}

// Handle Forgot Password
if (forgotPasswordBtn) {
    forgotPasswordBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        
        if (!auth) {
            showToast('Firebase config missing.', 'error');
            return;
        }

        const email = emailInput.value;
        if (!email) {
            showToast('Please enter your email address first', 'error');
            return;
        }
        try {
            await sendPasswordResetEmail(auth, email);
            showToast('Password reset email sent!', 'success');
        } catch (error) {
            handleAuthError(error);
        }
    });
}

function handleAuthError(error) {
    let msg = 'Authentication failed';
    switch (error.code) {
        case 'auth/invalid-credential':
        case 'auth/user-not-found':
        case 'auth/wrong-password':
            msg = 'Invalid email or password';
            break;
        case 'auth/email-already-in-use':
            msg = 'Email is already in use';
            break;
        case 'auth/weak-password':
            msg = 'Password is too weak';
            break;
        case 'auth/invalid-email':
            msg = 'Invalid email address';
            break;
    }
    showToast(msg, 'error');
}

function setLoading(isLoading) {
    if (!submitBtn) return;
    if (isLoading) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin" style="margin-right: 8px;"></i> Processing...';
    } else {
        submitBtn.disabled = false;
        const text = authForm.getAttribute('data-mode') === 'login' ? 'Sign In' : 'Create Account';
        submitBtn.innerHTML = text;
    }
}

// Global Toast Notifications for Auth Pages
window.showToast = function(message, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    // Inline styling for toast since auth pages don't load script.js
    if(type === 'error') toast.style.borderLeftColor = 'var(--danger)';
    
    const icon = type === 'success' ? 'fa-circle-check' : (type === 'error' ? 'fa-circle-xmark' : 'fa-circle-info');
    toast.innerHTML = `<i class="fa-solid ${icon}" style="color: var(--${type === 'error' ? 'danger' : (type === 'success' ? 'success' : 'primary-blue')})"></i> <span>${message}</span>`;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.4s cubic-bezier(0.4, 0, 0.2, 1) forwards';
        setTimeout(() => toast.remove(), 400);
    }, 3500);
};

// Re-initialize Magnetic and Glow Effects for Auth pages
document.querySelectorAll('.glow-card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty('--mouse-x', `${x}px`);
        card.style.setProperty('--mouse-y', `${y}px`);
    });
});

document.querySelectorAll('.magnetic').forEach(elem => {
    elem.addEventListener('mousemove', (e) => {
        const rect = elem.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        elem.style.transform = `translate(${x * 0.25}px, ${y * 0.25}px)`;
    });
    elem.addEventListener('mouseleave', () => {
        elem.style.transform = '';
    });
});
