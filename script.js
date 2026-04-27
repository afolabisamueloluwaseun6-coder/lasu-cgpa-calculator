// Global state
let semesters = [];
let simChart = null;
let currentMode = 'manual';
let pdfData = null;
let predictedSemesters = [];

const levelStructure = {
    '100': { semesters: ['100 Level - First Semester', '100 Level - Second Semester'], totalUnits: 48 },
    '200': { semesters: ['200 Level - First Semester', '200 Level - Second Semester'], totalUnits: 48 },
    '300': { semesters: ['300 Level - First Semester', '300 Level - Second Semester'], totalUnits: 48 },
    '400': { semesters: ['400 Level - First Semester', '400 Level - Second Semester'], totalUnits: 40 },
    '500': { semesters: ['500 Level - First Semester', '500 Level - Second Semester'], totalUnits: 40 }
};

const allLevels = ['100', '200', '300', '400', '500'];

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initializeEventListeners();
    setupDragAndDrop();
    updateLevelProgress();
});

function initializeEventListeners() {
    // Mode buttons
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const mode = this.getAttribute('data-mode');
            switchMode(mode);
        });
    });

    // Manual controls
    document.getElementById('addSemesterBtn').addEventListener('click', addSemesterManual);
    document.getElementById('simulateAllBtn').addEventListener('click', startFullSimulation);
    
    // Simulator
    document.getElementById('simulateBtn').addEventListener('click', runSimulation);
    
    // PDF upload area click
    document.getElementById('upload-area').addEventListener('click', () => {
        document.getElementById('pdf-file').click();
    });
    
    // PDF file input
    document.getElementById('pdf-file').addEventListener('change', handlePDFUpload);
    
    // PDF action buttons
    document.getElementById('load-all-semesters').addEventListener('click', loadAllSemestersFromPDF);
    document.getElementById('load-current-semester').addEventListener('click', loadCurrentSemesterFromPDF);
}

function switchMode(mode) {
    currentMode = mode;
    
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-mode') === mode) {
            btn.classList.add('active');
        }
    });
    
    const pdfMode = document.getElementById('pdf-mode');
    const manualControls = document.getElementById('manual-controls');
    
    if (mode === 'pdf') {
        pdfMode.classList.remove('hidden');
        manualControls.classList.add('hidden');
    } else {
        pdfMode.classList.add('hidden');
        manualControls.classList.remove('hidden');
    }
}

function addSemesterManual() {
    const nameInput = document.getElementById('newSemesterName');
    const name = nameInput.value.trim() || `Semester ${semesters.length + 1}`;
    addSemester(name);
    nameInput.value = '';
}

function addSemester(title) {
    const semester = {
        id: Date.now() + Math.random(),
        title: title,
        courses: []
    };
    semesters.push(semester);
    renderBoard();
    updateLevelProgress();
}

// Global function for course management
window.addCourse = function(semesterId) {
    const codeInput = document.getElementById(`code-${semesterId}`);
    const unitsInput = document.getElementById(`units-${semesterId}`);
    const statusInput = document.getElementById(`status-${semesterId}`);
    const gradeInput = document.getElementById(`grade-${semesterId}`);

    if (!codeInput || !unitsInput) return;

    const code = codeInput.value.trim().toUpperCase();
    const units = parseInt(unitsInput.value);
    const status = statusInput ? statusInput.value : 'C';
    const gradePoint = gradeInput ? parseInt(gradeInput.value) : 0;

    if (!code || isNaN(units) || units < 1) {
        alert('Please enter a valid course code and units');
        return;
    }

    const targetSemester = findSemester(semesterId);
    if (targetSemester) {
        targetSemester.courses.push({
            id: Date.now() + Math.random(),
            code: code,
            units: units,
            status: status,
            gradePoint: gradePoint
        });
        renderBoard();
        
        // Clear inputs
        codeInput.value = '';
        unitsInput.value = '';
    }
};

window.removeCourse = function(semesterId, courseId) {
    const targetSemester = findSemester(semesterId);
    if (targetSemester) {
        targetSemester.courses = targetSemester.courses.filter(c => c.id != courseId);
        renderBoard();
    }
};

window.removeSemester = function(semesterId) {
    semesters = semesters.filter(s => s.id != semesterId);
    predictedSemesters = predictedSemesters.filter(s => s.id != semesterId);
    renderBoard();
    updateLevelProgress();
};

function findSemester(semesterId) {
    return semesters.find(s => s.id == semesterId) || 
           predictedSemesters.find(s => s.id == semesterId);
}

function getGradeLetter(point) {
    const grades = ['F', 'E', 'D', 'C', 'B', 'A'];
    return grades[point] || 'F';
}

function renderBoard() {
    const board = document.getElementById('transcript-board');
    board.innerHTML = '';
    
    let cumulativeUnits = 0;
    let cumulativePoints = 0;

    const allSemesters = [...semesters, ...predictedSemesters];

    allSemesters.forEach((semester) => {
        let semUnits = 0;
        let semPoints = 0;
        let coursesHTML = '';

        semester.courses.forEach(course => {
            const points = course.units * course.gradePoint;
            semUnits += course.units;
            semPoints += points;
            
            coursesHTML += `
                <tr>
                    <td class="text-left"><b>${course.code}</b></td>
                    <td>${course.units}</td>
                    <td>${course.status}</td>
                    <td><b>${getGradeLetter(course.gradePoint)} = ${course.gradePoint}</b></td>
                    <td>${points}</td>
                    <td>
                        ${!semester.isPredicted ? `
                        <button onclick="removeCourse(${semester.id}, ${course.id})" 
                                class="btn-remove">
                            ✕
                        </button>
                        ` : '🔮'}
                    </td>
                </tr>
            `;
        });

        const semGPA = semUnits > 0 ? (semPoints / semUnits).toFixed(2) : "0.00";
        
        cumulativeUnits += semUnits;
        cumulativePoints += semPoints;
        const cgpa = cumulativeUnits > 0 ? (cumulativePoints / cumulativeUnits).toFixed(2) : "0.00";

        const card = document.createElement('div');
        card.className = `semester-card ${semester.isPredicted ? 'predicted-semester' : ''}`;
        card.innerHTML = `
            <div class="semester-header">
                <span>${semester.isPredicted ? '🔮 Predicted: ' : '📚 '}${semester.title}</span>
                ${!semester.isPredicted ? `
                <button onclick="removeSemester(${semester.id})" class="btn-delete">
                    🗑️ Delete
                </button>
                ` : '<span class="ai-badge">🤖 AI Predicted</span>'}
            </div>
            ${!semester.isPredicted ? `
            <div class="course-input-row">
                <input type="text" id="code-${semester.id}" placeholder="Course Code (e.g. MTH 101)" style="flex:2">
                <input type="number" id="units-${semester.id}" placeholder="Units" style="flex:1" min="1" max="6">
                <select id="status-${semester.id}" style="flex:1">
                    <option value="C">C (Compulsory)</option>
                    <option value="E">E (Elective)</option>
                    <option value="R">R (Required)</option>
                </select>
                <select id="grade-${semester.id}" style="flex:1.5">
                    <option value="5">A = 5</option>
                    <option value="4">B = 4</option>
                    <option value="3">C = 3</option>
                    <option value="2">D = 2</option>
                    <option value="1">E = 1</option>
                    <option value="0">F = 0</option>
                </select>
                <button class="btn btn-gold" onclick="addCourse(${semester.id})">+ Add</button>
            </div>
            ` : ''}
            <table>
                <thead>
                    <tr>
                        <th class="text-left">Course Code</th>
                        <th>Units</th>
                        <th>Status</th>
                        <th>Grade</th>
                        <th>TCP</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>${coursesHTML || '<tr><td colspan="6" class="empty-row">No courses added yet</td></tr>'}</tbody>
            </table>
            <div class="semester-footer">
                <div class="sem-gpa">📊 Semester: TNU: ${semUnits} | TCP: ${semPoints} | GPA: ${semGPA}</div>
                <div class="cum-cgpa">📈 Cumulative: CTNU: ${cumulativeUnits} | CTCP: ${cumulativePoints} | CGPA: ${cgpa}</div>
            </div>
        `;
        board.appendChild(card);
    });

    updateGlobalSummary(cumulativeUnits, cumulativePoints);
}

function updateGlobalSummary(ctnu, ctcp) {
    const cgpa = ctnu > 0 ? (ctcp / ctnu).toFixed(2) : "0.00";
    document.getElementById('global-ctnu').innerText = ctnu;
    document.getElementById('global-ctcp').innerText = ctcp;
    document.getElementById('global-cgpa').innerText = cgpa;

    let degreeClass = "Pending";
    let status = "In Progress";
    
    if (cgpa >= 4.50) degreeClass = "First Class Honours";
    else if (cgpa >= 3.50) degreeClass = "Second Class Honours (Upper Division)";
    else if (cgpa >= 2.40) degreeClass = "Second Class Honours (Lower Division)";
    else if (cgpa >= 1.50) degreeClass = "Third Class Honours";
    else if (cgpa >= 1.00) degreeClass = "Pass Degree";
    else if (cgpa > 0) degreeClass = "Fail";

    if (cgpa >= 1.50) status = "Good Standing";
    else if (cgpa > 0) status = "Probation";

    document.getElementById('global-class').innerText = `Class of Degree: ${degreeClass}`;
    document.getElementById('global-status').innerText = `Status: ${status}`;
    
    window.currentGlobalCTNU = ctnu;
    window.currentGlobalCTCP = ctcp;
    window.currentGlobalCGPA = parseFloat(cgpa);
}

function updateLevelProgress() {
    const progressDiv = document.getElementById('level-progress');
    const allSemesters = [...semesters, ...predictedSemesters];
    const completedLevels = new Set();
    
    allSemesters.forEach(sem => {
        const level = sem.title.split(' ')[0];
        if (sem.courses.length > 0) {
            completedLevels.add(level);
        }
    });

    let html = '';
    allLevels.forEach(level => {
        const isCompleted = completedLevels.has(level);
        let className = 'level-badge';
        if (isCompleted) className += ' completed';
        
        html += `<span class="${className}">${level} Level ${isCompleted ? '✓' : ''}</span>`;
    });
    
    progressDiv.innerHTML = html;
}

// PDF Functions - FIXED
function setupDragAndDrop() {
    const uploadArea = document.getElementById('upload-area');
    
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        const file = e.dataTransfer.files[0];
        if (file && file.type === 'application/pdf') {
            processPDF(file);
        }
    });
}

function handlePDFUpload(event) {
    const file = event.target.files[0];
    if (file) {
        processPDF(file);
    }
}

async function processPDF(file) {
    const statusDiv = document.getElementById('pdf-status');
    const previewDiv = document.getElementById('pdf-preview');
    const contentPre = document.getElementById('pdf-content');
    const pdfActions = document.getElementById('pdf-actions');
    
    statusDiv.innerHTML = '⏳ Processing PDF...';
    
    try {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        
        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map(item => item.str).join(' ');
            fullText += pageText + '\n';
        }
        
        // Show preview
        previewDiv.classList.remove('hidden');
        contentPre.textContent = fullText;
        
        // Parse courses from PDF text
        pdfData = parseLASUPDF(fullText);
        
        if (pdfData && pdfData.semesters.length > 0) {
            statusDiv.innerHTML = `
                <div class="success-message">
                    ✅ PDF Processed Successfully!<br>
                    <small>
                        Found ${pdfData.semesters.length} semesters | 
                        Total Courses: ${pdfData.totalCourses} | 
                        CTNU: ${pdfData.ctnu} | 
                        CGPA: ${pdfData.cgpa.toFixed(2)}
                    </small>
                </div>
            `;
            pdfActions.classList.remove('hidden');
        } else {
            statusDiv.innerHTML = `
                <div class="warning-message">
                    ⚠️ Could not parse courses. Please check the preview.
                </div>
            `;
        }
    } catch (error) {
        statusDiv.innerHTML = `
            <div class="error-message">
                ❌ Error processing PDF: ${error.message}
            </div>
        `;
        console.error('PDF Error:', error);
    }
}

function parseLASUPDF(text) {
    const data = {
        semesters: [],
        totalCourses: 0,
        ctnu: 0,
        ctcp: 0,
        cgpa: 0
    };
    
    // Extract academic summary
    const summaryMatch = text.match(/Academic Summary:.*?CTNUP?:\s*(\d+)\s*CTCP:\s*(\d+)\s*CTNU:\s*(\d+)\s*CGPA:\s*([\d.]+)/i);
    if (summaryMatch) {
        data.ctnu = parseInt(summaryMatch[3]);
        data.ctcp = parseInt(summaryMatch[2]);
        data.cgpa = parseFloat(summaryMatch[4]);
    }
    
    // Parse semesters and courses
    const semesterPattern = /(\d{4}\/\d{4})\s+(\d+)\s*Level\s*(First|Second)\s*Semester:::/g;
    let semMatch;
    let lastIndex = 0;
    
    while ((semMatch = semesterPattern.exec(text)) !== null) {
        const semesterTitle = `${semMatch[2]} Level - ${semMatch[3]} Semester`;
        const semesterStart = semMatch.index;
        
        // Find next semester or end
        const nextSemester = new RegExp(semesterPattern.source, 'g');
        nextSemester.lastIndex = semesterPattern.lastIndex;
        const nextMatch = nextSemester.exec(text);
        const semesterEnd = nextMatch ? nextMatch.index : text.length;
        
        // Extract courses for this semester
        const semesterText = text.substring(semesterStart, semesterEnd);
        const courses = parseCoursesFromSemester(semesterText);
        
        if (courses.length > 0) {
            data.semesters.push({
                title: semesterTitle,
                courses: courses
            });
            data.totalCourses += courses.length;
        }
    }
    
    return data;
}

function parseCoursesFromSemester(semesterText) {
    const courses = [];
    
    // Pattern for course: CODE UNITS STATUS GRADE_POINT CREDIT_POINT
    const coursePattern = /([A-Z]+\s*\d+[A-Z]?)\s+(\d+)\s+([CER])\s+(\d+)\s+(\d+)/g;
    let match;
    
    while ((match = coursePattern.exec(semesterText)) !== null) {
        const code = match[1].trim();
        const units = parseInt(match[2]);
        const status = match[3];
        const gradePoint = parseInt(match[4]);
        const creditPoint = parseInt(match[5]);
        
        // Validate - credit point should equal units * grade point
        if (creditPoint === units * gradePoint) {
            courses.push({
                id: Date.now() + Math.random(),
                code: code,
                units: units,
                status: status,
                gradePoint: gradePoint
            });
        }
    }
    
    return courses;
}

function loadAllSemestersFromPDF() {
    if (!pdfData || pdfData.semesters.length === 0) {
        alert('No semester data to load');
        return;
    }
    
    semesters = [];
    pdfData.semesters.forEach(semData => {
        semesters.push({
            id: Date.now() + Math.random(),
            title: semData.title,
            courses: semData.courses
        });
    });
    
    renderBoard();
    updateLevelProgress();
    document.getElementById('transcript-board').scrollIntoView({ behavior: 'smooth' });
}

function loadCurrentSemesterFromPDF() {
    if (!pdfData || pdfData.semesters.length === 0) {
        alert('No semester data to load');
        return;
    }
    
    // Load only the last semester as current
    const lastSemData = pdfData.semesters[pdfData.semesters.length - 1];
    semesters.push({
        id: Date.now() + Math.random(),
        title: lastSemData.title,
        courses: lastSemData.courses
    });
    
    renderBoard();
    updateLevelProgress();
    document.getElementById('transcript-board').scrollIntoView({ behavior: 'smooth' });
}

// Simulation Functions
function startFullSimulation() {
    if (semesters.length === 0) {
        alert('Please add at least one semester with courses first.');
        return;
    }
    
    const usePrediction = confirm(
        '🔮 Full Semester Simulation\n\n' +
        'Would you like the system to AUTO-PREDICT your remaining semesters?\n\n' +
        'Click OK for Machine Prediction (auto-fill grades)\n' +
        'Click Cancel for Manual Input (you enter grades)'
    );
    
    if (usePrediction) {
        autoPredictRemainingSemesters();
    } else {
        manualSimulateRemainingSemesters();
    }
}

function autoPredictRemainingSemesters() {
    const target = parseFloat(document.getElementById('targetCGPA').value);
    
    // Determine remaining semesters
    const lastSemester = semesters[semesters.length - 1];
    const lastTitle = lastSemester ? lastSemester.title : '100 Level - First Semester';
    
    let allSemesterNames = [];
    allLevels.forEach(level => {
        levelStructure[level].semesters.forEach(semTitle => {
            allSemesterNames.push(semTitle);
        });
    });
    
    const currentIndex = allSemesterNames.indexOf(lastTitle);
    const remainingSemesterNames = allSemesterNames.slice(currentIndex + 1);
    
    if (remainingSemesterNames.length === 0) {
        alert('No more semesters to simulate!');
        return;
    }
    
    predictedSemesters = [];
    const coursesPerSemester = 6; // Average LASU courses
    const unitsPerCourse = 3; // Average units
    
    remainingSemesterNames.forEach((semTitle, index) => {
        const courses = [];
        
        for (let i = 0; i < coursesPerSemester; i++) {
            const gradePoint = generateGradeForCGPA(target);
            courses.push({
                id: Date.now() + Math.random(),
                code: `${semTitle.split(' ')[0]}${String.fromCharCode(67 + i)}${String.fromCharCode(83 + index)}`,
                units: unitsPerCourse,
                status: 'C',
                gradePoint: gradePoint
            });
        }
        
        predictedSemesters.push({
            id: Date.now() + index + 1000,
            title: semTitle,
            courses: courses,
            isPredicted: true
        });
    });
    
    renderBoard();
    updateLevelProgress();
    runSimulation();
    
    document.getElementById('transcript-board').scrollIntoView({ behavior: 'smooth' });
}

function manualSimulateRemainingSemesters() {
    const lastSemester = semesters[semesters.length - 1];
    const lastTitle = lastSemester ? lastSemester.title : '100 Level - First Semester';
    
    let allSemesterNames = [];
    allLevels.forEach(level => {
        levelStructure[level].semesters.forEach(semTitle => {
            allSemesterNames.push(semTitle);
        });
    });
    
    const currentIndex = allSemesterNames.indexOf(lastTitle);
    const remainingSemesterNames = allSemesterNames.slice(currentIndex + 1);
    
    if (remainingSemesterNames.length === 0) {
        alert('No more semesters to add!');
        return;
    }
    
    alert(
        `📝 Manual Simulation Mode\n\n` +
        `You have ${remainingSemesterNames.length} remaining semester(s):\n` +
        remainingSemesterNames.map((s, i) => `${i+1}. ${s}`).join('\n') +
        `\n\nSemesters will be added below. Please add courses manually.`
    );
    
    remainingSemesterNames.forEach(semTitle => {
        addSemester(semTitle);
    });
    
    document.getElementById('transcript-board').scrollIntoView({ behavior: 'smooth' });
}

function generateGradeForCGPA(targetCGPA) {
    const rand = Math.random();
    if (targetCGPA >= 4.5) {
        return rand < 0.6 ? 5 : rand < 0.9 ? 4 : 3;
    } else if (targetCGPA >= 3.5) {
        return rand < 0.3 ? 5 : rand < 0.6 ? 4 : rand < 0.9 ? 3 : 2;
    } else if (targetCGPA >= 2.4) {
        return rand < 0.2 ? 5 : rand < 0.4 ? 4 : rand < 0.7 ? 3 : rand < 0.9 ? 2 : 1;
    } else {
        return rand < 0.2 ? 4 : rand < 0.4 ? 3 : rand < 0.7 ? 2 : rand < 0.9 ? 1 : 0;
    }
}

function runSimulation() {
    if (!window.currentGlobalCTNU || window.currentGlobalCTNU === 0) {
        alert('Please add courses first.');
        return;
    }

    const target = parseFloat(document.getElementById('targetCGPA').value);
    
    // Auto-calculate remaining units (assuming 200 total required)
    const totalRequiredUnits = 200;
    let remainingUnits = totalRequiredUnits - window.currentGlobalCTNU;
    
    // If predicted semesters exist, use their units instead
    if (predictedSemesters.length > 0) {
        remainingUnits = predictedSemesters.reduce((sum, sem) => 
            sum + sem.courses.reduce((s, c) => s + c.units, 0), 0
        );
    }
    
    if (remainingUnits <= 0) {
        remainingUnits = totalRequiredUnits - window.currentGlobalCTNU;
    }

    const totalFutureUnits = window.currentGlobalCTNU + remainingUnits;
    const requiredTotalPoints = target * totalFutureUnits;
    const missingPoints = requiredTotalPoints - window.currentGlobalCTCP;
    const requiredGPA = missingPoints / remainingUnits;

    const resultEl = document.getElementById('simResult');
    const progressDiv = document.getElementById('simulationProgress');
    
    let html = '';
    
    if (requiredGPA > 5.0) {
        html = `
            <div class="result-warning">
                🚫 <b>Impossible Target!</b><br>
                You need <b>${requiredGPA.toFixed(2)} GPA</b> but maximum is 5.00<br>
                <small>Remaining units: ${remainingUnits}</small>
            </div>
        `;
    } else if (requiredGPA <= 0) {
        html = `
            <div class="result-success">
                ✅ <b>Target Already Secured!</b><br>
                You're on track for ${target.toFixed(2)} CGPA
            </div>
        `;
    } else {
        html = `
            <div class="result-success">
                🎯 <b>Simulation Result:</b><br>
                To graduate with <b>${target.toFixed(2)} CGPA</b>, you need:<br>
                <b class="required-gpa">${requiredGPA.toFixed(2)} GPA</b> in your remaining <b>${remainingUnits} units</b>
            </div>
        `;
    }
    
    resultEl.innerHTML = html;
    
    if (predictedSemesters.length > 0) {
        const predictedUnits = predictedSemesters.reduce((sum, sem) => 
            sum + sem.courses.reduce((s, c) => s + c.units, 0), 0
        );
        const finalCGPA = calculateFinalCGPA();
        
        progressDiv.innerHTML = `
            <div class="simulation-progress">
                <h4>🔮 Simulation Progress</h4>
                <p>Predicted ${predictedSemesters.length} semester(s) with machine learning</p>
                <p>Total Predicted Units: ${predictedUnits}</p>
                <p><b>Expected Final CGPA: ${finalCGPA.toFixed(2)}</b></p>
            </div>
        `;
    }

    renderChart(
        window.currentGlobalCGPA, 
        requiredGPA > 5.0 ? 5.0 : Math.max(0, requiredGPA), 
        target
    );
}

function calculateFinalCGPA() {
    let totalUnits = window.currentGlobalCTNU || 0;
    let totalPoints = window.currentGlobalCTCP || 0;
    
    predictedSemesters.forEach(sem => {
        sem.courses.forEach(course => {
            totalUnits += course.units;
            totalPoints += course.units * course.gradePoint;
        });
    });
    
    return totalUnits > 0 ? totalPoints / totalUnits : 0;
}

function renderChart(current, required, target) {
    const ctx = document.getElementById('cgpaChart').getContext('2d');
    if (simChart) simChart.destroy();

    simChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Current CGPA', 'Required GPA', 'Target CGPA'],
            datasets: [{
                label: 'Grade Points Average',
                data: [
                    parseFloat(current.toFixed(2)), 
                    parseFloat(required.toFixed(2)), 
                    parseFloat(target.toFixed(2))
                ],
                backgroundColor: [
                    'rgba(0, 51, 102, 0.8)',
                    'rgba(255, 204, 0, 0.8)',
                    'rgba(40, 167, 69, 0.8)'
                ],
                borderColor: [
                    '#003366',
                    '#ffcc00',
                    '#28a745'
                ],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    max: 5.0,
                    min: 0,
                    ticks: {
                        stepSize: 0.5,
                        callback: function(value) {
                            return value.toFixed(2);
                        }
                    },
                    title: {
                        display: true,
                        text: 'CGPA Scale (0.00 - 5.00)'
                    }
                }
            },
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `CGPA: ${context.raw.toFixed(2)}`;
                        }
                    }
                }
            }
        }
    });
}

// Initialize
updateGlobalSummary(0, 0);
updateLevelProgress();