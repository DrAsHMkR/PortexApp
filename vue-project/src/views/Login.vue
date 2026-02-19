

<script>
export default {
  data() {
    return {
      username: '',
      password: ''
    };
  },
  methods: {
    handleLogin() {
      console.log('handleLogin ejecutado'); // Mensaje de depuración
      // Simulación de autenticación básica
      const users = [
        { username: 'admin', password: 'admin123', role: 'admin' },
        { username: 'driver', password: 'driver123', role: 'driver' },
        { username: 'user', password: 'user123', role: 'user' }
      ];

      const user = users.find(
        u => u.username === this.username && u.password === this.password
      );

      if (user) {
        // Redirigir según el rol del usuario
        if (user.role === 'admin') {
          this.$router.push('/admin');
        } else if (user.role === 'driver') {
          this.$router.push('/choferes');
        } else if (user.role === 'user') {
          this.$router.push('/inicio');
        }
      } else {
        alert('Usuario o contraseña incorrectos');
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