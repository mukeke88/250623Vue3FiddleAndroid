<template>
  <div class="register-container">
    <h1>Register</h1>
    <form @submit.prevent="handleRegister" class="register-form">
      <div class="form-group">
        <label for="username">Username:</label>
        <input type="text" id="username" v-model="username" required />
      </div>
      <div class="form-group">
        <label for="email">Email:</label>
        <input type="email" id="email" v-model="email" required />
      </div>
      <div class="form-group">
        <label for="password">Password:</label>
        <input type="password" id="password" v-model="password" required />
      </div>
      <button type="submit" class="register-button">Register</button>
    </form>
    <p v-if="error" class="error-message">{{ error }}</p>
    <p v-if="success" class="success-message">{{ success }}</p>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { useRouter } from 'vue-router';

const authStore = useAuthStore();
const router = useRouter();

const username = ref('');
const email = ref('');
const password = ref('');
const error = ref(null);
const success = ref(null);

const handleRegister = async () => {
  error.value = null;
  success.value = null;
  try {
    await authStore.register({ username: username.value, email: email.value, password: password.value });
    success.value = 'Registration successful! You can now log in.';
    router.push('/login'); // Redirect to login page after successful registration
  } catch (err) {
    error.value = err.message || 'Failed to register. Please try again.';
  }
};
</script>

<style scoped>
.register-container {
  max-width: 400px;
  margin: 50px auto;
  padding: 30px;
  border-radius: 10px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  background-color: #ffffff;
  text-align: center;
  font-family: 'Arial', sans-serif;
}

h1 {
  color: #333;
  margin-bottom: 25px;
  font-size: 2em;
}

.register-form .form-group {
  margin-bottom: 20px;
  text-align: left;
}

.register-form label {
  display: block;
  margin-bottom: 8px;
  color: #555;
  font-weight: bold;
}

.register-form input[type="text"],
.register-form input[type="email"],
.register-form input[type="password"] {
  width: calc(100% - 20px);
  padding: 12px 10px;
  border: 1px solid #ddd;
  border-radius: 5px;
  font-size: 1em;
  box-sizing: border-box;
}

.register-form input[type="text"]:focus,
.register-form input[type="email"]:focus,
.register-form input[type="password"]:focus {
  border-color: #007bff;
  outline: none;
  box-shadow: 0 0 5px rgba(0, 123, 255, 0.2);
}

.register-button {
  background-color: #007bff;
  color: white;
  padding: 12px 25px;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 1.1em;
  font-weight: bold;
  transition: background-color 0.3s ease, transform 0.2s ease;
  width: 100%;
  margin-top: 15px;
}

.register-button:hover {
  background-color: #0056b3;
  transform: translateY(-2px);
}

.register-button:active {
  transform: translateY(0);
}

.error-message {
  color: #dc3545;
  margin-top: 20px;
  font-size: 0.95em;
}

.success-message {
  color: #28a745;
  margin-top: 20px;
  font-size: 0.95em;
}
</style>
