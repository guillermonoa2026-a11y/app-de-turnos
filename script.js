// Supabase Configuration
const SUPABASE_URL = 'https://wpsfffresfogotrjishu.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_244zlPJJbGEt3f4leXYRHA_pD7ED-nB';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// State
let currentDate = new Date();
let selectedDate = null;
let selectedTime = null;
const WHATSAPP_NUMBER = '54385154857740';

// DOM Elements
const monthYearText = document.getElementById('currentMonthYear');
const calendarDaysGrid = document.getElementById('calendarDays');
const prevMonthBtn = document.getElementById('prevMonth');
const nextMonthBtn = document.getElementById('nextMonth');
const timeSlotsSection = document.getElementById('timeSlotsSection');
const timeSlotsGrid = document.getElementById('timeSlotsGrid');
const selectedDateText = document.getElementById('selectedDateText');
const bookingFormSection = document.getElementById('bookingFormSection');
const bookingForm = document.getElementById('bookingForm');
const summaryDateText = document.getElementById('summaryDate');
const summaryTimeText = document.getElementById('summaryTime');
const successModal = document.getElementById('successModal');
const closeModalBtn = document.getElementById('closeModal');

// Init
function init() {
    renderCalendar();
    addListeners();
}

function addListeners() {
    prevMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    });

    nextMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    });

    bookingForm.addEventListener('submit', handleBooking);
    closeModalBtn.addEventListener('click', () => {
        successModal.classList.add('hidden');
        resetApp();
    });
}

function renderCalendar() {
    calendarDaysGrid.innerHTML = '';
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    monthYearText.textContent = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(currentDate);

    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Fill empty days
    for (let i = 0; i < firstDayOfMonth; i++) {
        const emptyDiv = document.createElement('div');
        emptyDiv.classList.add('calendar-day', 'empty');
        calendarDaysGrid.appendChild(emptyDiv);
    }

    // Fill actual days
    for (let day = 1; day <= daysInMonth; day++) {
        const dayDiv = document.createElement('div');
        dayDiv.classList.add('calendar-day');
        dayDiv.textContent = day;

        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        
        // Mark today
        const today = new Date();
        if (day === today.getDate() && month === today.getMonth() && year === today.getFullYear()) {
            dayDiv.classList.add('today');
        }

        dayDiv.addEventListener('click', () => selectDate(year, month, day, dayDiv));
        calendarDaysGrid.appendChild(dayDiv);
    }
}

async function selectDate(year, month, day, element) {
    // UI Update
    document.querySelectorAll('.calendar-day').forEach(d => d.classList.remove('selected'));
    element.classList.add('selected');

    selectedDate = new Date(year, month, day);
    selectedDateText.textContent = `${day}/${month + 1}/${year}`;
    
    // Show slots section
    timeSlotsSection.classList.remove('hidden');
    bookingFormSection.classList.add('hidden');
    
    renderTimeSlots(selectedDate);
}

async function renderTimeSlots(date) {
    timeSlotsGrid.innerHTML = '';
    const slots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '16:00', '16:30', '17:00', '17:30'];
    
    const dateStr = date.toISOString().split('T')[0];
    
    // Fetch occupied slots from Supabase
    let occupiedSlots = [];
    if (supabaseClient) {
        const { data } = await supabaseClient.from('turnos').select('hora').eq('fecha', dateStr);
        if (data) occupiedSlots = data.map(t => t.hora);
    }

    slots.forEach(time => {
        const slotBtn = document.createElement('button');
        slotBtn.classList.add('slot');
        slotBtn.textContent = time;

        if (occupiedSlots.includes(time)) {
            slotBtn.classList.add('occupied');
            slotBtn.disabled = true;
        } else {
            slotBtn.addEventListener('click', () => selectTime(time, slotBtn));
        }

        timeSlotsGrid.appendChild(slotBtn);
    });
}

function selectTime(time, element) {
    document.querySelectorAll('.slot').forEach(s => s.classList.remove('selected'));
    element.classList.add('selected');
    
    selectedTime = time;
    
    // Show booking form
    bookingFormSection.classList.remove('hidden');
    summaryDateText.textContent = selectedDate.toLocaleDateString('es-ES');
    summaryTimeText.textContent = time;
    
    // Scroll to form
    bookingFormSection.scrollIntoView({ behavior: 'smooth' });
}

async function handleBooking(e) {
    e.preventDefault();
    
    const name = document.getElementById('userName').value;
    const phone = document.getElementById('userPhone').value;
    const dateStr = selectedDate.toISOString().split('T')[0];

    const turnoData = {
        nombre: name,
        telefono: phone,
        fecha: dateStr,
        hora: selectedTime,
        creado_at: new Date().toISOString()
    };

    try {
        if (supabaseClient) {
            const { error } = await supabaseClient.from('turnos').insert([turnoData]);
            if (error) throw error;
        }

        // Send WhatsApp
        sendWhatsApp(turnoData);

        // Show Success
        successModal.classList.remove('hidden');

    } catch (error) {
        console.error('Error al guardar turno:', error);
        alert('Hubo un error al guardar el turno. Por favor intenta de nuevo.');
    }
}

function sendWhatsApp(data) {
    const message = `*COMPROBANTE DE TURNO*%0A%0A` +
        `*Paciente:* ${data.nombre}%0A` +
        `*Fecha:* ${data.fecha}%0A` +
        `*Hora:* ${data.hora}%0A%0A` +
        `_Este es un comprobante automático de su reserva._`;
    
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${message}`;
    window.open(url, '_blank');
}

function resetApp() {
    selectedDate = null;
    selectedTime = null;
    timeSlotsSection.classList.add('hidden');
    bookingFormSection.classList.add('hidden');
    bookingForm.reset();
    renderCalendar();
}

init();
