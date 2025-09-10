// --- SCRIPT.JS ---

document.addEventListener('DOMContentLoaded', () => {

    // --- 1. INTERACTIVE CANVAS BACKGROUND ---
    const canvas = document.getElementById('interactive-bg');
    const ctx = canvas.getContext('2d');
    let particlesArray;

    function setupCanvas() {
        if (!canvas) return;
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    setupCanvas();

    const mouse = { x: null, y: null };

    window.addEventListener('mousemove', (event) => {
        mouse.x = event.x;
        mouse.y = event.y;
    });
    window.addEventListener('mouseout', () => {
        mouse.x = undefined;
        mouse.y = undefined;
    });

    class Particle {
        constructor(x, y, dirX, dirY, size, color) {
            this.x = x; this.y = y; this.dirX = dirX; this.dirY = dirY;
            this.size = size; this.color = color;
        }
        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2, false);
            ctx.fillStyle = this.color;
            ctx.fill();
        }
        update() {
            if (this.x > canvas.width || this.x < 0) { this.dirX = -this.dirX; }
            if (this.y > canvas.height || this.y < 0) { this.dirY = -this.dirY; }
            this.x += this.dirX;
            this.y += this.dirY;
            this.draw();
        }
    }

    function initParticles() {
        if (!canvas) return;
        particlesArray = [];
        const isDarkMode = document.documentElement.classList.contains('dark');
        const particleColor = isDarkMode ? '#0ea5e9' : '#0284c7'; // Lighter/Darker Sky Blue
        let numberOfParticles = (canvas.height * canvas.width) / 9000;
        for (let i = 0; i < numberOfParticles; i++) {
            let size = (Math.random() * 2) + 1;
            let x = (Math.random() * ((innerWidth - size * 2) - (size * 2)) + size * 2);
            let y = (Math.random() * ((innerHeight - size * 2) - (size * 2)) + size * 2);
            let dirX = (Math.random() * 0.4) - 0.2;
            let dirY = (Math.random() * 0.4) - 0.2;
            particlesArray.push(new Particle(x, y, dirX, dirY, size, particleColor));
        }
    }

    function connectParticles() {
        if (!canvas) return;
        const isDarkMode = document.documentElement.classList.contains('dark');
        const lineColor = isDarkMode ? 'rgba(14, 165, 233, OPACITY)' : 'rgba(2, 132, 199, OPACITY)';
        
        for (let a = 0; a < particlesArray.length; a++) {
            for (let b = a; b < particlesArray.length; b++) {
                let distance = Math.sqrt(Math.pow(particlesArray[a].x - particlesArray[b].x, 2) + Math.pow(particlesArray[a].y - particlesArray[b].y, 2));
                if (distance < 100) {
                    let opacity = 1 - (distance / 100);
                    ctx.strokeStyle = lineColor.replace('OPACITY', opacity);
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(particlesArray[a].x, particlesArray[a].y);
                    ctx.lineTo(particlesArray[b].x, particlesArray[b].y);
                    ctx.stroke();
                }
            }
        }
    }

    function animateCanvas() {
        if (!canvas) return;
        requestAnimationFrame(animateCanvas);
        ctx.clearRect(0, 0, innerWidth, innerHeight);
        particlesArray.forEach(p => p.update());
        connectParticles();
    }

    window.addEventListener('resize', () => {
        setupCanvas();
        initParticles();
    });

    initParticles();
    animateCanvas();
    
    // --- 2. TO-DO APP LOGIC ---

    // DOM Element Selection
    const taskForm = document.getElementById('task-form');
    const taskInput = document.getElementById('task-input');
    const taskList = document.getElementById('task-list');
    const hologramContainer = document.getElementById('hologram-container');
    const projectForm = document.getElementById('project-form');
    const projectInput = document.getElementById('project-input');
    const projectList = document.getElementById('project-list');
    const filterLinks = document.getElementById('filters');
    const searchInput = document.getElementById('search-input');
    const currentViewTitle = document.getElementById('current-view-title');
    const htmlEl = document.documentElement;
    const editModal = document.getElementById('edit-modal');
    const toastContainer = document.getElementById('toast-container');
    const voiceCommandBtn = document.getElementById('voice-command-btn');
    const exportBtn = document.getElementById('export-btn');

    // State Management
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    let projects = JSON.parse(localStorage.getItem('projects')) || ['General'];
    let streakData = JSON.parse(localStorage.getItem('streakData')) || { count: 0, lastCompletionDate: null };
    let currentFilter = 'all'; 
    let currentProject = 'All Tasks';

    const showToast = (message, type = 'info') => {
        const toast = document.createElement('div');
        let bgColor, icon;
        switch (type) {
            case 'success': bgColor = 'bg-green-500'; icon = '<i class="fa-solid fa-check-circle"></i>'; break;
            case 'error': bgColor = 'bg-red-500'; icon = '<i class="fa-solid fa-times-circle"></i>'; break;
            default: bgColor = 'bg-sky-500'; icon = '<i class="fa-solid fa-info-circle"></i>'; break;
        }
        toast.className = `flex items-center gap-3 text-white font-bold py-3 px-5 rounded-lg shadow-lg toast-in ${bgColor}`;
        toast.innerHTML = `${icon}<span>${message}</span>`;
        if (toastContainer) toastContainer.appendChild(toast);

        // Hide after 3 seconds
        setTimeout(() => {
            toast.classList.remove('toast-in');
            toast.classList.add('toast-out');
            // Remove toast after animation ends
            toast.addEventListener('animationend', () => toast.remove(), { once: true });
        }, 3000);
    };
    
    const saveData = () => {
        localStorage.setItem('tasks', JSON.stringify(tasks));
        localStorage.setItem('projects', JSON.stringify(projects));
        localStorage.setItem('streakData', JSON.stringify(streakData));
    };

    const renderApp = () => {
        renderProjects();
        renderTasks();
        updateFilterCounts(); 
    };
    if (exportBtn) {
    exportBtn.addEventListener('click', () => {
        // 1. Check if there are tasks to export
        if (tasks.length === 0) {
            showToast('No tasks to export.', 'error'); // Using your existing toast function
            return;
        }

        // 2. Convert the tasks array to a JSON string
        const dataStr = JSON.stringify(tasks, null, 2); // The 'null, 2' makes the JSON file readable
        
        // 3. Create a Blob (a file-like object) from the JSON string
        const blob = new Blob([dataStr], { type: 'application/json' });

        // 4. Create a temporary link to trigger the download
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        
        // 5. Set the filename for the download
        const date = new Date().toISOString().slice(0, 10); // e.g., "2025-09-08"
        link.download = `tasks-${date}.json`;
        
        // 6. Programmatically click the link and then remove it
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url); // Clean up the URL object

        showToast('Tasks exported successfully!', 'success');
    });
}

   const renderProjects = () => {
    if (!projectList) return;
    projectList.innerHTML = '';
    projects.forEach(project => {
        const isActive = project === currentProject;
        const activeClass = isActive ? 'bg-slate-700 text-sky-400' : 'hover:bg-slate-700';
        const projectElement = document.createElement('li');
        
        // Buttons will only be added if the project is NOT "General"
        const buttonsHTML = project !== 'General' 
            ? `
            <div class="flex items-center gap-4">
                <button class="edit-project-btn text-slate-400 hover:text-cyan-400" data-project="${project}">
                    <i class="fa-solid fa-pencil fa-xs"></i>
                </button>
                <button class="delete-project-btn text-slate-400 hover:text-red-500" data-project="${project}">
                    <i class="fa-solid fa-trash fa-xs"></i>
                </button>
            </div>
            ` 
            : '';

        projectElement.innerHTML = `
            <div class="flex items-center justify-between w-full p-2 rounded-md transition-colors ${activeClass}">
                <a href="#" class="project-link flex-grow" data-project="${project}">
                    <span>${project}</span>
                </a>
                ${buttonsHTML}
            </div>
        `;
        projectList.appendChild(projectElement);
    });
};

const updateFilterCounts = () => {
    if (!filterLinks) return;

    // Calculate the counts based on the main 'tasks' array
    const totalTasks = tasks.length;
    const pendingTasks = tasks.filter(task => !task.completed).length;
    const completedTasks = tasks.filter(task => task.completed).length;
    
    const today = new Date().toISOString().slice(0, 10);
    const todayTasks = tasks.filter(task => task.dueDate === today && !task.completed).length;

    // Update the HTML for each filter link
    filterLinks.querySelector('[data-filter="all"] span').textContent = `All (${totalTasks})`;
    filterLinks.querySelector('[data-filter="pending"] span').textContent = `Pending (${pendingTasks})`;
    filterLinks.querySelector('[data-filter="completed"] span').textContent = `Completed (${completedTasks})`;
    filterLinks.querySelector('[data-filter="today"] span').textContent = `Today (${todayTasks})`;
};
    const renderTasks = () => {
        if (!taskList || !filterLinks) return;
        filterLinks.querySelectorAll('a').forEach(link => link.classList.remove('bg-slate-700', 'text-sky-400'));
        if (currentProject === 'All Tasks') {
            const activeFilterLink = filterLinks.querySelector(`[data-filter="${currentFilter}"]`);
            if (activeFilterLink) {
                activeFilterLink.classList.add('bg-slate-700', 'text-sky-400');
            }
        }
        taskList.innerHTML = '';
        let tasksToRender = [...tasks];

        if (currentProject !== 'All Tasks') {
            tasksToRender = tasksToRender.filter(task => task.project === currentProject);
            if(currentViewTitle) currentViewTitle.textContent = currentProject;
        } else {
            const filterName = currentFilter.charAt(0).toUpperCase() + currentFilter.slice(1);
            if(currentViewTitle) currentViewTitle.textContent = `${filterName} Tasks`;
        }
        
        const today = new Date().toISOString().slice(0, 10);
        if (currentProject === 'All Tasks') {
            switch (currentFilter) {
                case 'today': tasksToRender = tasksToRender.filter(task => task.dueDate === today && !task.completed); break;
                case 'pending': tasksToRender = tasksToRender.filter(task => !task.completed); break;
                case 'completed': tasksToRender = tasksToRender.filter(task => task.completed); break;
            }
        }
        if (searchInput) {
            const searchQuery = searchInput.value.toLowerCase();
            if (searchQuery) {
                tasksToRender = tasksToRender.filter(task => task.text.toLowerCase().includes(searchQuery));
            }
        }

        if (tasksToRender.length === 0) {
            taskList.innerHTML = `<li class="text-slate-500 text-center p-4">No tasks here. Looks like a good time to relax!</li>`;
            return;
        }

        tasksToRender.forEach(task => {
            const taskElement = document.createElement('li'); // Use LI for semantic list
            taskElement.className = 'task-item relative group bg-slate-800/60 border-y border-sky-900/50 p-3 transition-all duration-300 hover:border-sky-700/80 hover:bg-slate-800/90';
            taskElement.dataset.id = task.id;

   taskElement.innerHTML = `
<div class="relative group font-fira transition-all duration-300 ease-out list-none ${task.completed ? 'opacity-50' : 'hover:-translate-y-1 hover:scale-[1.03]'}">
  
  <!-- Main Card Body -->
  <div class="relative flex items-center justify-between w-full p-4
              bg-slate-800/50 backdrop-blur-md border border-slate-700 
              rounded-xl shadow-lg transition-all duration-300
              group-hover:border-cyan-400/50 group-hover:shadow-cyan-500/40
              ${task.completed ? 'bg-slate-900/70 line-through text-slate-500' : 'text-cyan-200'}">

    <!-- Left: Checkbox & Task -->
    <div class="flex items-center gap-4 z-10 overflow-hidden">
      <button class="complete-btn text-2xl transition-colors shrink-0
                     ${task.completed ? 'text-cyan-400' : 'text-slate-500 hover:text-cyan-300'}">
        <i class="fa-solid ${task.completed ? 'fa-check-square' : 'fa-square'}"></i>
      </button>
      <span class="truncate text-sm sm:text-lg font-medium tracking-wide sm:tracking-wide">
  ${task.text}
</span>

    </div>

    <!-- Right: Due Date & Actions -->
   <div class="flex items-center gap-2 sm:gap-4 z-10 overflow-hidden">

       ${task.dueDate ? `
        <span class="hidden sm:flex items-center text-xs px-3 py-1 rounded-full
                     bg-gradient-to-r from-cyan-700 to-sky-700 text-white/90 shadow-md tracking-wider">
          <i class="fa-regular fa-calendar-check mr-1"></i>${task.dueDate}
        </span>` : ''}

      <!-- Edit/Delete Buttons -->
      <div class="flex items-center gap-3 text-lg">
        <button class="edit-btn hover:text-emerald-400 transition-colors">
          <i class="fa-solid fa-pen-to-square"></i>
        </button>
        <button class="delete-btn hover:text-red-500 transition-colors">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      </div>
    </div>

    <!-- Neon Corner Glows -->
    <div class="absolute top-0 left-0 h-full w-full pointer-events-none">
      <div class="absolute -top-1 -left-1 w-5 h-5 border-t-2 border-l-2 border-cyan-400 opacity-0 group-hover:opacity-60 transition-all duration-300"></div>
      <div class="absolute -top-1 -right-1 w-5 h-5 border-t-2 border-r-2 border-cyan-400 opacity-0 group-hover:opacity-60 transition-all duration-300"></div>
      <div class="absolute -bottom-1 -left-1 w-5 h-5 border-b-2 border-l-2 border-cyan-400 opacity-0 group-hover:opacity-60 transition-all duration-300"></div>
      <div class="absolute -bottom-1 -right-1 w-5 h-5 border-b-2 border-r-2 border-cyan-400 opacity-0 group-hover:opacity-60 transition-all duration-300"></div>
    </div>

  </div>
</div>
`;







            
            // Add entrance animation class
            taskElement.classList.add('task-entering');
            taskList.appendChild(taskElement);
        });
    };
    
    const addTask = (text) => {
        const newTask = {
            id: Date.now(), text, completed: false,
            project: currentProject === 'All Tasks' || projects.length === 0 ? 'General' : currentProject,
            dueDate: null, notes: "", priority: "low", tags: []
        };
        tasks.push(newTask);
        saveData();
        renderApp();
        showToast('Task added successfully!', 'success');
    };

    const openEditModal = (task) => {
        if (!editModal) return;
        editModal.innerHTML = `
<div class="bg-slate-800 rounded-xl shadow-2xl p-4 sm:p-6 w-full max-w-2xl border border-slate-700 mx-2 sm:mx-4">
    <h2 class="text-xl sm:text-2xl font-bold mb-3 sm:mb-4">Edit Task</h2>
    <form id="edit-task-form">
        <input type="hidden" id="edit-task-id" value="${task.id}">
        
        <!-- Task Text -->
        <input 
            type="text" 
            id="edit-task-text" 
            class="w-full bg-slate-700 p-2 sm:p-3 rounded-md mb-3 sm:mb-4 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-sky-500" 
            value="${task.text}">
        
        <!-- Notes -->
        <div class="mb-3 sm:mb-4">
            <label class="block text-xs sm:text-sm font-medium text-slate-400 mb-1 sm:mb-2">Notes</label>
            <textarea 
                id="edit-task-notes" 
                rows="4" 
                class="w-full bg-slate-700 p-2 sm:p-3 rounded-md text-sm sm:text-base" 
                placeholder="Add extra details...">${task.notes || ''}</textarea>
        </div>
        
        <!-- Date + Project -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 mb-3 sm:mb-4">
            <div>
                <label class="block text-xs sm:text-sm font-medium text-slate-400 mb-1 sm:mb-2">Due Date</label>
                <input 
                    type="date" 
                    id="edit-task-due-date" 
                    class="w-full bg-slate-700 p-2 sm:p-3 rounded-md text-sm sm:text-base" 
                    value="${task.dueDate || ''}">
            </div>
            <div>
                <label class="block text-xs sm:text-sm font-medium text-slate-400 mb-1 sm:mb-2">Project</label>
                <select 
                    id="edit-task-project" 
                    class="w-full bg-slate-700 p-2 sm:p-3 rounded-md text-sm sm:text-base">
                    ${projects.map(p => `<option value="${p}" ${p === task.project ? 'selected' : ''}>${p}</option>`).join('')}
                </select>
            </div>
        </div>
        
        <!-- Buttons -->
        <div class="flex flex-col sm:flex-row justify-end gap-2 sm:gap-4">
            <button type="button" id="cancel-edit" class="bg-slate-600 hover:bg-slate-500 font-bold py-2 px-4 sm:px-5 rounded-lg text-sm sm:text-base">Cancel</button>
            <button type="submit" class="bg-sky-600 hover:bg-sky-500 font-bold py-2 px-4 sm:px-5 rounded-lg text-sm sm:text-base">Save Changes</button>
        </div>
    </form>
</div>`;

        editModal.classList.remove('hidden');
        document.getElementById('cancel-edit').addEventListener('click', () => editModal.classList.add('hidden'));
        document.getElementById('edit-task-form').addEventListener('submit', handleEditSubmit);
    };

    const handleEditSubmit = (e) => {
        e.preventDefault();
        const id = document.getElementById('edit-task-id').value;
        const task = tasks.find(t => t.id == id);
        if (task) {
            task.text = document.getElementById('edit-task-text').value;
            task.notes = document.getElementById('edit-task-notes').value;
            task.dueDate = document.getElementById('edit-task-due-date').value;
            task.project = document.getElementById('edit-task-project').value;
        }
        saveData();
        renderApp();
        if (editModal) editModal.classList.add('hidden');
        showToast('Task updated!', 'info');
    };

    if (taskForm) {
        taskForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (taskInput) {
                const text = taskInput.value.trim();
                if (text) addTask(text);
                taskInput.value = '';
            }
            if (hologramContainer) {
                hologramContainer.style.animation = 'glitch-intense 0.4s steps(2, end)';
                setTimeout(() => {
                    hologramContainer.style.animation = 'float 5s ease-in-out infinite';
                }, 400);
            }
        });
    }

    if (projectForm) {
        projectForm.addEventListener('submit', (e) => {
            e.preventDefault();
            if (projectInput) {
                const newProject = projectInput.value.trim();
                if (newProject && !projects.includes(newProject)) {
                    projects.push(newProject);
                    saveData();
                    renderProjects();
                    projectInput.value = '';
                }
            }
        });
    }
    
    if (taskList) {
        taskList.addEventListener('click', (e) => {
            const taskItem = e.target.closest('.task-item');
            if (!taskItem) return;

            const id = taskItem.dataset.id;
            const task = tasks.find(t => t.id == id);
            if (!task) return;

            // Only act if a button inside the item was clicked
            const button = e.target.closest('button');
            if (!button) return;

            // --- DELETE ---
            if (button.classList.contains('delete-btn')) {
                tasks = tasks.filter(t => t.id != id);
                saveData();
                taskItem.classList.add('task-deleting'); // Use existing deleting animation
                taskItem.addEventListener('animationend', () => taskItem.remove(), { once: true });
                showToast('Task deleted', 'error');
                return;
            }

            // --- COMPLETE ---
            if (button.classList.contains('complete-btn')) {
                task.completed = !task.completed;
                saveData();
                renderApp();
                showToast(`Task marked as ${task.completed ? 'completed' : 'incomplete'}`, 'info');
                return;
            }

            // --- EDIT ---
            if (button.classList.contains('edit-btn')) {
                openEditModal(task);
                return;
            }
        });
    }


    // THIS IS YOUR CURRENT CODE
if (projectList) {
    // ... (your existing projectList click listener)
}


// ADD THIS ENTIRE NEW BLOCK OF CODE BELOW IT
if (projectList) {
    projectList.addEventListener('click', (e) => {
        e.preventDefault();

        const target = e.target.closest('button, a');
        if (!target) return;

        // --- Handle Project Selection ---
        if (target.classList.contains('project-link')) {
            currentProject = target.dataset.project;
            currentFilter = 'all';
            renderApp();
        }

        // --- Handle Project Deletion ---
       if (target.classList.contains('delete-project-btn')) {
    const projectToDelete = target.dataset.project;
    
    // 1. UPDATED WARNING MESSAGE
    if (confirm(`Are you sure you want to delete the "${projectToDelete}" project?\n\nThis will also delete ALL tasks within it. This action cannot be undone.`)) {
        
        // 2. DELETE TASKS associated with the project
        tasks = tasks.filter(task => task.project !== projectToDelete);
        
        // Filter out the deleted project from the projects array
        projects = projects.filter(p => p !== projectToDelete);

        // If the currently viewed project was deleted, switch to 'All Tasks'
        if (currentProject === projectToDelete) {
            currentProject = 'All Tasks';
        }

        saveData();
        renderApp();
        showToast(`Project "${projectToDelete}" and all its tasks were deleted.`, 'error');
    }
}

        // --- Handle Project Editing ---
        if (target.classList.contains('edit-project-btn')) {
            const oldProjectName = target.dataset.project;
            const newProjectName = prompt('Enter the new name for the project:', oldProjectName);

            // Validate the new name
            if (!newProjectName || newProjectName.trim() === '') {
                showToast('Project name cannot be empty.', 'error');
                return;
            }
            if (projects.includes(newProjectName.trim())) {
                showToast('A project with this name already exists.', 'error');
                return;
            }

            const newName = newProjectName.trim();

            // Update the project name in the projects array
            const projectIndex = projects.findIndex(p => p === oldProjectName);
            if (projectIndex !== -1) {
                projects[projectIndex] = newName;
            }

            // Update all tasks that belonged to the old project
            tasks.forEach(task => {
                if (task.project === oldProjectName) {
                    task.project = newName;
                }
            });

            // Update the current view if it was the renamed project
            if (currentProject === oldProjectName) {
                currentProject = newName;
            }

            saveData();
            renderApp();
            showToast(`Project renamed to "${newName}".`, 'info');
        }
    });
}

    if (filterLinks) {
        filterLinks.addEventListener('click', (e) => {
            e.preventDefault();
            const filterLink = e.target.closest('a');
            if (filterLink) {
                currentProject = 'All Tasks';
                currentFilter = filterLink.dataset.filter;
                renderApp();
            }
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', renderApp);
    }
    
    
    
    // Voice Command Functionality
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition;
    let isListening = false;
    
    if (SpeechRecognition && voiceCommandBtn) {
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.lang = 'en-US';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
    
        recognition.onresult = (event) => {
            const speechResult = event.results[0][0].transcript;
            addTask(speechResult);
        };
    
        recognition.onerror = (event) => {
            let errorMessage = 'An error occurred during recognition.';
            if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
                errorMessage = 'Microphone permission was denied.';
            } else if (event.error === 'no-speech') {
                errorMessage = 'No speech was detected. Please try again.';
            }
            showToast(errorMessage, 'error');
        };
    
        recognition.onend = () => {
            isListening = false;
            const span = voiceCommandBtn.querySelector('span');
            if (span) span.textContent = 'VOICE COMMAND';
            voiceCommandBtn.classList.remove('bg-red-500', 'animate-pulse');
            voiceCommandBtn.classList.add('bg-sky-600');
            voiceCommandBtn.disabled = false;
        };
    
        const toggleVoiceRecognition = () => {
            if (isListening) {
                recognition.stop();
            } else {
                try {
                    recognition.start();
                    isListening = true;
                    const span = voiceCommandBtn.querySelector('span');
                    if (span) span.textContent = 'LISTENING...';
                    voiceCommandBtn.classList.remove('bg-sky-600');
                    voiceCommandBtn.classList.add('bg-red-500', 'animate-pulse');
                    voiceCommandBtn.disabled = false;
                    showToast('Listening for your command...', 'info');
                } catch (error) {
                    showToast('Could not start listening. Please wait a moment.', 'error');
                    isListening = false;
                }
            }
        };
        
        voiceCommandBtn.addEventListener('click', toggleVoiceRecognition);
    
    } else if (voiceCommandBtn) {
        voiceCommandBtn.disabled = true;
        const span = voiceCommandBtn.querySelector('span');
        if (span) span.textContent = 'NOT SUPPORTED';
        showToast('Speech recognition is not supported in your browser.', 'error');
    }

    
    renderApp();
});


