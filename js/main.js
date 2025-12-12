// js/main.js - Punto de entrada
import { Game } from './game.js';

document.addEventListener('DOMContentLoaded', () => {
    try {
        console.log('🎮 Cargando Tutifruti Online...');
        
        // Crear instancia del juego
        const game = new Game('game-container');
        
        // Para debugging en consola
        window.game = game;
        
        console.log('✅ Juego cargado correctamente');
        
        // Mostrar ayuda para debugging
        console.log('💡 Tip: Escribe "game.debugState()" en la consola para ver el estado del juego');
        
    } catch (error) {
        console.error('❌ Error al cargar el juego:', error);
        
        // Mostrar mensaje de error al usuario
        const container = document.getElementById('game-container');
        if (container) {
            container.innerHTML = `
                <div style="
                    text-align: center;
                    padding: 50px;
                    background: white;
                    border-radius: 10px;
                    box-shadow: 0 5px 15px rgba(0,0,0,0.1);
                    max-width: 600px;
                    margin: 50px auto;
                ">
                    <h1 style="color: #dc3545;">⚠️ Error al cargar el juego</h1>
                    <p>Lo sentimos, ha ocurrido un error. Por favor, recarga la página.</p>
                    <p style="color: #666; font-size: 0.9em;">Detalles: ${error.message}</p>
                    <button onclick="location.reload()" style="
                        background: linear-gradient(to right, #6a11cb, #2575fc);
                        color: white;
                        border: none;
                        padding: 12px 24px;
                        border-radius: 5px;
                        cursor: pointer;
                        font-size: 1.1em;
                        margin-top: 20px;
                    ">
                        🔄 Recargar página
                    </button>
                </div>
            `;
        }
    }
});