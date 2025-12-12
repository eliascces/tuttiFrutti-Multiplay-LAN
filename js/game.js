export class Game {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        
        // Estado del juego
        this.selectedCategories = [];
        this.currentLetter = '';
        this.timeLeft = 120;
        this.timer = null;
        this.isPlaying = false;
        this.playerAnswers = {};
        this.score = 0;
        this.gameState = 'menu'; // menu, playing, results
        
        // Configuración
        this.categories = [
            { id: 'name', label: 'Nombre', example: 'Ana' },
            { id: 'surname', label: 'Apellido', example: 'Alvarez' },
            { id: 'place', label: 'Ciudad/País', example: 'Alemania' },
            { id: 'animal', label: 'Animal', example: 'Águila' },
            { id: 'fruit', label: 'Fruta/Verdura', example: 'Aguacate' },
            { id: 'color', label: 'Color', example: 'Azul' },
            { id: 'object', label: 'Objeto', example: 'Armario' },
            { id: 'profession', label: 'Profesión', example: 'Arquitecto' },
            { id: 'movie', label: 'Película/Serie', example: 'Avatar' },
            { id: 'brand', label: 'Marca', example: 'Adidas' }
        ];
        
        this.init();
    }
    
    init() {
        console.log('🎮 Inicializando Tutifruti...');
        this.hideLoading();
        this.showContainer();
        this.createScreens();
        this.setupEventListeners();
        this.loadDefaultCategories();
        this.showStartScreen();
    }
    
    hideLoading() {
        const loading = document.getElementById('loading');
        if (loading) {
            loading.style.display = 'none';
        }
    }
    
    showContainer() {
        if (this.container) {
            this.container.style.display = 'block';
        }
    }
    
    createScreens() {
        this.createStartScreen();
        this.createGameScreen();
        this.createResultsScreen();
    }
    
    //  PANTALLA DE INICIO 
    createStartScreen() {
        const screen = document.createElement('div');
        screen.id = 'start-screen';
        screen.className = 'screen active';
        
        // Título
        const title = document.createElement('h1');
        title.innerHTML = '🎮 TUTIFRUTI ONLINE';
        
        // Instrucciones
        const instructions = this.createInstructions();
        
        // Selección de categorías
        const categorySelection = this.createCategorySelection();
        
        // Botón de inicio
        const startButton = document.createElement('button');
        startButton.id = 'start-game';
        startButton.className = 'btn btn-primary';
        startButton.innerHTML = '🎯 ¡Comenzar Juego!';
        
        screen.append(title, instructions, categorySelection, startButton);
        this.container.appendChild(screen);
    }
    
    createInstructions() {
        const container = document.createElement('div');
        container.className = 'instructions';
        
        const title = document.createElement('h2');
        title.textContent = '¿Cómo jugar?';
        
        const list = document.createElement('ol');
        const steps = [
            'Elige las categorías para jugar',
            'Selecciona una letra aleatoria',
            '¡Escribe una palabra para cada categoría que empiece con esa letra!',
            'Tienes 2 minutos para completar todas',
            'Obtienes 10 puntos por respuesta única, 5 si alguien más tiene la misma'
        ];
        
        steps.forEach(step => {
            const li = document.createElement('li');
            li.textContent = step;
            list.appendChild(li);
        });
        
        container.append(title, list);
        return container;
    }
    
    createCategorySelection() {
        const container = document.createElement('div');
        container.className = 'categories-selection';
        
        const title = document.createElement('h2');
        title.textContent = 'Selecciona las categorías:';
        
        const list = document.createElement('div');
        list.className = 'categories-list';
        
        this.categories.forEach((category, index) => {
            const label = document.createElement('label');
            
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.className = 'category-check';
            checkbox.value = category.id;
            checkbox.checked = index < 6; // Primeras 6 por defecto
            
            const text = document.createTextNode(` ${category.label}`);
            
            label.append(checkbox, text);
            list.appendChild(label);
        });
        
        container.append(title, list);
        return container;
    }
    
    //  PANTALLA DE JUEGO 
    createGameScreen() {
        const screen = document.createElement('div');
        screen.id = 'game-screen';
        screen.className = 'screen';
        
        // Header del juego
        const header = this.createGameHeader();
        
        // Tabla del juego
        const tableContainer = document.createElement('div');
        tableContainer.className = 'game-table';
        tableContainer.innerHTML = `
            <table id="game-table">
                <thead>
                    <tr id="categories-row"></tr>
                </thead>
                <tbody id="answers-body"></tbody>
            </table>
        `;
        
        // Controles
        const controls = this.createGameControls();
        
        screen.append(header, tableContainer, controls);
        this.container.appendChild(screen);
    }
    
    createGameHeader() {
        const header = document.createElement('div');
        header.className = 'game-header';
        
        // Letra actual
        const letterDisplay = document.createElement('div');
        letterDisplay.className = 'letter-display';
        
        const letterLabel = document.createElement('span');
        letterLabel.className = 'letter-label';
        letterLabel.textContent = 'Letra:';
        
        const letter = document.createElement('span');
        letter.id = 'current-letter';
        letter.className = 'letter';
        letter.textContent = 'A';
        
        letterDisplay.append(letterLabel, letter);
        
        // Temporizador
        const timer = document.createElement('div');
        timer.className = 'timer';
        
        const clockIcon = document.createElement('i');
        clockIcon.className = 'fas fa-clock';
        
        const time = document.createElement('span');
        time.id = 'time-left';
        time.textContent = '120';
        
        const seconds = document.createTextNode('s');
        
        timer.append(clockIcon, time, seconds);
        
        // Botón terminar
        const endButton = document.createElement('button');
        endButton.id = 'end-game';
        endButton.className = 'btn btn-secondary';
        endButton.innerHTML = '⏹️ Terminar';
        
        header.append(letterDisplay, timer, endButton);
        return header;
    }
    
    createGameControls() {
        const controls = document.createElement('div');
        controls.className = 'controls';
        
        const newLetterBtn = document.createElement('button');
        newLetterBtn.id = 'new-letter';
        newLetterBtn.className = 'btn btn-secondary';
        newLetterBtn.innerHTML = '🔄 Nueva Letra';
        
        const finishBtn = document.createElement('button');
        finishBtn.id = 'tutifruti-btn';
        finishBtn.className = 'btn btn-primary';
        finishBtn.innerHTML = '🏁 ¡TUTIFRUTI!';
        
        controls.append(newLetterBtn, finishBtn);
        return controls;
    }
    
    //  PANTALLA DE RESULTADOS 
    createResultsScreen() {
        const screen = document.createElement('div');
        screen.id = 'results-screen';
        screen.className = 'screen';
        
        // Se llenará dinámicamente
        this.container.appendChild(screen);
    }
    
    //  MÉTODOS DE INICIALIZACIÓN 
    setupEventListeners() {
        // Botón comenzar juego
        document.addEventListener('click', (e) => {
            if (e.target.id === 'start-game') {
                this.startGame();
            }
            
            if (e.target.id === 'new-letter') {
                this.generateNewLetter();
            }
            
            if (e.target.id === 'tutifruti-btn') {
                this.finishRound();
            }
            
            if (e.target.id === 'end-game') {
                this.endGame();
            }
            
            if (e.target.id === 'play-again') {
                this.playAgain();
            }
            
            if (e.target.id === 'back-to-menu') {
                this.backToMenu();
            }
        });
        
        // Tecla Enter para iniciar
        document.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && 
                document.getElementById('start-screen').classList.contains('active')) {
                this.startGame();
            }
        });
    }
    
    loadDefaultCategories() {
        // Cargar categorías por defecto (primeras 6)
        this.selectedCategories = this.categories.slice(0, 6).map(cat => cat.id);
    }
    
    //  MÉTODOS DE CONTROL DE PANTALLAS 
    showStartScreen() {
        this.hideAllScreens();
        document.getElementById('start-screen').classList.add('active');
    }
    
    showGameScreen() {
        this.hideAllScreens();
        document.getElementById('game-screen').classList.add('active');
    }
    
    showResultsScreen() {
        this.hideAllScreens();
        document.getElementById('results-screen').classList.add('active');
    }
    
    hideAllScreens() {
        const screens = document.querySelectorAll('.screen');
        screens.forEach(screen => {
            screen.classList.remove('active');
        });
    }
    
    //MÉTODOS PRINCIPALES DEL JUEGO 
    startGame() {
        // Cargar categorías seleccionadas
        this.loadSelectedCategories();
        
        // Validar que haya al menos una categoría
        if (this.selectedCategories.length === 0) {
            alert('¡Selecciona al menos una categoría para jugar!');
            return;
        }
        
        // Generar letra inicial
        this.generateNewLetter();
        
        // Crear tabla de juego
        this.createGameTable();
        
        // Iniciar temporizador
        this.startTimer();
        
        // Mostrar pantalla de juego
        this.showGameScreen();
        
        // Resetear estado
        this.playerAnswers = {};
        this.score = 0;
        this.isPlaying = true;
        
        console.log('🎮 Juego iniciado con categorías:', this.selectedCategories);
    }
    
    loadSelectedCategories() {
        const checkboxes = document.querySelectorAll('.category-check:checked');
        this.selectedCategories = Array.from(checkboxes).map(cb => cb.value);
    }
    
    generateNewLetter() {
        const letters = 'ABCDEFGHIJKLMNOPQRSTUVYZ'; // Sin Ñ, W, X
        this.currentLetter = letters[Math.floor(Math.random() * letters.length)];
        
        // Actualizar display
        document.getElementById('current-letter').textContent = this.currentLetter;
        
        // Limpiar respuestas anteriores
        this.clearAnswers();
        
        console.log('🔤 Nueva letra:', this.currentLetter);
    }
    
    clearAnswers() {
        const inputs = document.querySelectorAll('#answers-body input');
        inputs.forEach(input => {
            input.value = '';
            input.style.backgroundColor = '';
            input.style.borderColor = '';
        });
        
        this.playerAnswers = {};
    }
    
    createGameTable() {
        const categoriesRow = document.getElementById('categories-row');
        const answersBody = document.getElementById('answers-body');
        
        // Limpiar tabla anterior
        categoriesRow.innerHTML = '';
        answersBody.innerHTML = '';
        
        // Crear encabezados de categorías
        this.selectedCategories.forEach(categoryId => {
            const category = this.categories.find(c => c.id === categoryId);
            const th = document.createElement('th');
            th.textContent = category ? category.label : categoryId;
            categoriesRow.appendChild(th);
        });
        
        // Crear fila para inputs
        const row = document.createElement('tr');
        
        this.selectedCategories.forEach(categoryId => {
            const category = this.categories.find(c => c.id === categoryId);
            const td = document.createElement('td');
            const input = document.createElement('input');
            
            input.type = 'text';
            input.placeholder = `Ej: ${category ? category.example : '...'}`;
            input.dataset.category = categoryId;
            
            // Evento para guardar respuesta
            input.addEventListener('input', (e) => {
                this.saveAnswer(categoryId, e.target.value);
                
                // Validación visual básica
                const answer = e.target.value.trim().toUpperCase();
                if (answer && answer.startsWith(this.currentLetter)) {
                    input.style.backgroundColor = '#e7f7e7';
                    input.style.borderColor = '#28a745';
                } else if (answer) {
                    input.style.backgroundColor = '#ffeaea';
                    input.style.borderColor = '#dc3545';
                } else {
                    input.style.backgroundColor = '';
                    input.style.borderColor = '';
                }
            });
            
            td.appendChild(input);
            row.appendChild(td);
        });
        
        answersBody.appendChild(row);
    }
    
    saveAnswer(category, answer) {
        this.playerAnswers[category] = answer.trim().toUpperCase();
    }
    
    startTimer() {
        const timeDisplay = document.getElementById('time-left');
        
        // Resetear tiempo
        this.timeLeft = 120;
        timeDisplay.textContent = this.timeLeft;
        
        // Resetear color
        timeDisplay.parentElement.style.color = '';
        
        // Limpiar timer anterior
        if (this.timer) {
            clearInterval(this.timer);
        }
        
        // Iniciar nuevo timer
        this.timer = setInterval(() => {
            this.timeLeft--;
            timeDisplay.textContent = this.timeLeft;
            
            // Cambiar color cuando quedan 30 segundos
            if (this.timeLeft <= 30) {
                timeDisplay.parentElement.style.color = '#ff6b6b';
            }
            
            // Si se acaba el tiempo
            if (this.timeLeft <= 0) {
                this.finishRound();
            }
        }, 1000);
    }
    
    finishRound() {
        if (!this.isPlaying) return;
        
        // Detener temporizador
        clearInterval(this.timer);
        this.isPlaying = false;
        
        // Calcular puntuación
        this.calculateScore();
        
        // Mostrar resultados
        this.showResults();
        
        console.log('🏁 Ronda terminada. Puntuación:', this.score);
    }
    
    calculateScore() {
        this.score = 0;
        
        // Versión simple: 10 puntos por cada respuesta válida
        Object.values(this.playerAnswers).forEach(answer => {
            if (answer && answer.startsWith(this.currentLetter)) {
                this.score += 10;
            }
        });
    }
    
    showResults() {
        const screen = document.getElementById('results-screen');
        
        // Crear contenido de resultados
        screen.innerHTML = '';
        
        // Título
        const title = document.createElement('h2');
        title.innerHTML = '🏆 ¡Juego Terminado!';
        
        // Puntuación
        const scoreDisplay = document.createElement('div');
        scoreDisplay.className = 'score-display';
        
        const scoreText = document.createElement('h3');
        scoreText.innerHTML = 'Tu puntuación: ';
        
        const scoreValue = document.createElement('span');
        scoreValue.id = 'final-score';
        scoreValue.textContent = this.score;
        
        const scoreSuffix = document.createTextNode(' puntos');
        
        scoreText.append(scoreValue, scoreSuffix);
        scoreDisplay.appendChild(scoreText);
        
        // Tabla de resultados
        const resultsTable = this.createResultsTable();
        
        // Botones de acción
        const actions = document.createElement('div');
        actions.className = 'actions';
        
        const playAgainBtn = document.createElement('button');
        playAgainBtn.id = 'play-again';
        playAgainBtn.className = 'btn btn-primary';
        playAgainBtn.innerHTML = '🔄 Jugar de nuevo';
        
        const menuBtn = document.createElement('button');
        menuBtn.id = 'back-to-menu';
        menuBtn.className = 'btn btn-secondary';
        menuBtn.innerHTML = '🏠 Menú principal';
        
        actions.append(playAgainBtn, menuBtn);
        
        // Ensamblar pantalla
        screen.append(title, scoreDisplay, resultsTable, actions);
        
        // Mostrar pantalla
        this.showResultsScreen();
    }
    
    createResultsTable() {
        const container = document.createElement('div');
        container.className = 'results-table';
        
        const table = document.createElement('table');
        
        // Encabezados
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        
        ['Categoría', 'Tu respuesta', 'Puntos'].forEach(text => {
            const th = document.createElement('th');
            th.textContent = text;
            headerRow.appendChild(th);
        });
        
        thead.appendChild(headerRow);
        
        // Cuerpo de la tabla
        const tbody = document.createElement('tbody');
        tbody.id = 'results-body';
        
        this.selectedCategories.forEach(categoryId => {
            const category = this.categories.find(c => c.id === categoryId);
            const answer = this.playerAnswers[categoryId] || '-';
            const isValid = answer !== '-' && answer.startsWith(this.currentLetter);
            const points = isValid ? 10 : 0;
            
            const row = document.createElement('tr');
            
            // Celda categoría
            const tdCategory = document.createElement('td');
            tdCategory.textContent = category ? category.label : categoryId;
            
            // Celda respuesta
            const tdAnswer = document.createElement('td');
            tdAnswer.textContent = answer;
            
            // Celda puntos
            const tdPoints = document.createElement('td');
            tdPoints.textContent = points;
            
            // Añadir celdas a la fila
            row.append(tdCategory, tdAnswer, tdPoints);
            
            // Resaltar errores
            if (!isValid && answer !== '-') {
                row.style.backgroundColor = '#ffeaea';
            }
            
            tbody.appendChild(row);
        });
        
        table.append(thead, tbody);
        container.appendChild(table);
        
        return container;
    }
    
    endGame() {
        if (confirm('¿Estás seguro de que quieres terminar el juego?')) {
            this.finishRound();
        }
    }
    
    playAgain() {
        // Resetear estado
        this.playerAnswers = {};
        this.score = 0;
        
        // Nueva letra
        this.generateNewLetter();
        
        // Reiniciar temporizador
        this.startTimer();
        
        // Volver a pantalla de juego
        this.showGameScreen();
        this.isPlaying = true;
        
        console.log('🔄 Juego reiniciado');
    }
    
    backToMenu() {
        // Detener temporizador
        clearInterval(this.timer);
        
        // Resetear estado completo
        this.playerAnswers = {};
        this.score = 0;
        this.isPlaying = false;
        
        // Restaurar color del temporizador
        const timer = document.querySelector('.timer');
        if (timer) {
            timer.style.color = '';
        }
        
        // Volver al inicio
        this.showStartScreen();
        
        console.log('🏠 Volviendo al menú principal');
    }
    
    // ==================== MÉTODOS DE VALIDACIÓN ====================
    validateAnswer(answer, letter) {
        if (!answer || answer.trim() === '') {
            return { valid: false, reason: 'Campo vacío' };
        }
        
        const cleanAnswer = answer.trim().toUpperCase();
        
        if (!cleanAnswer.startsWith(letter)) {
            return { 
                valid: false, 
                reason: `Debe empezar con "${letter}"` 
            };
        }
        
        if (cleanAnswer.length < 2) {
            return { valid: false, reason: 'Muy corta' };
        }
        
        return { valid: true, reason: 'Respuesta válida' };
    }
    
    // ==================== MÉTODOS DE UTILIDAD ====================
    getCategoryById(id) {
        return this.categories.find(cat => cat.id === id);
    }
    
    getExampleForCategory(categoryId) {
        const category = this.getCategoryById(categoryId);
        return category ? category.example : '...';
    }
    
    // ==================== DEBUG/HELPERS ====================
    debugState() {
        console.log('=== ESTADO DEL JUEGO ===');
        console.log('Letra actual:', this.currentLetter);
        console.log('Tiempo restante:', this.timeLeft);
        console.log('Jugando:', this.isPlaying);
        console.log('Categorías seleccionadas:', this.selectedCategories);
        console.log('Respuestas:', this.playerAnswers);
        console.log('Puntuación:', this.score);
        console.log('========================');
    }
}

// Para hacerlo accesible globalmente
if (typeof window !== 'undefined') {
    window.TutifrutiGame = Game;
}