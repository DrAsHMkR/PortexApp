<template>
  <div class="login-container">
    <h1>Iniciar Sesión</h1>
  </div>
</template>

<script>
export default {
  methods: {
    redirectUser(role) {
      // Redirigir según el rol del usuario
      if (role === 'admin') {
        this.$router.push('/admin');
      } else if (role === 'driver') {
        this.$router.push('/choferes');
      } else if (role === 'user') {
        this.$router.push('/inicio');
      } else {
        this.$router.push('/login'); // Redirigir al login si no hay rol válido
      }
    }
  }
};
</script>

<style scoped>
.login-container {
  max-width: 400px;
  margin: 0 auto;
  padding: 20px;
  border: 1px solid #ccc;
  border-radius: 5px;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.1);
}

h1 {
  text-align: center;
}

form {
  display: flex;
  flex-direction: column;
}

label {
  margin-bottom: 5px;
}

input {
  margin-bottom: 15px;
  padding: 10px;
  font-size: 16px;
  border: 1px solid #ccc;
  border-radius: 5px;
}

button {
  padding: 10px;
  font-size: 16px;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}

button:hover {
  background-color: #0056b3;
}
</style>