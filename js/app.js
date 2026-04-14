const eventForm = document.getElementById("eventForm");
const titleInput = document.getElementById("title");
const dateInput = document.getElementById("date");
const descriptionInput = document.getElementById("description");
const submitButton = document.getElementById("submitButton");
const cancelEditButton = document.getElementById("cancelEditButton");
const filterFrom = document.getElementById("filterFrom");
const filterTo = document.getElementById("filterTo");
const eventList = document.getElementById("eventList");
const eventCount = document.getElementById("eventCount");
const exportPdfButton = document.getElementById("exportPdfButton");

const STORAGE_KEY = "agendaEventos";
let eventos = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let editingId = null;

function guardarEventos() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(eventos));
}

function formatearFecha(fecha) {
    return new Date(fecha).toLocaleDateString("es-ES", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function obtenerEventosFiltrados() {
    const desde = filterFrom.value;
    const hasta = filterTo.value;

    return eventos
        .slice()
        .sort((a, b) => a.date.localeCompare(b.date))
        .filter(evento => {
            if (!desde && !hasta) return true;
            if (desde && evento.date < desde) return false;
            if (hasta && evento.date > hasta) return false;
            return true;
        });
}

function actualizarResumen() {
    const lista = obtenerEventosFiltrados();
    if (lista.length === 0) {
        eventCount.textContent = "No hay eventos dentro del rango seleccionado.";
        return;
    }
    eventCount.textContent = `${lista.length} evento${lista.length === 1 ? "" : "s"} encontrados.`;
}

function crearTarjetaEvento(evento) {
    const item = document.createElement("li");
    item.className = "event-card";
    item.innerHTML = `
        <div class="event-heading">
            <div>
                <h3 class="event-title">${evento.title}</h3>
                <p class="event-date">${formatearFecha(evento.date)}</p>
            </div>
            <div class="event-actions">
                <button class="button button-secondary button-small" type="button" data-action="edit">Editar</button>
                <button class="button button-secondary button-small" type="button" data-action="delete">Eliminar</button>
            </div>
        </div>
        <p class="event-description">${evento.description}</p>
        <div class="event-meta">
            <span class="event-label">ID: ${evento.id}</span>
        </div>
    `;

    const editButton = item.querySelector("button[data-action='edit']");
    const deleteButton = item.querySelector("button[data-action='delete']");

    editButton.addEventListener("click", () => iniciarEdicion(evento.id));
    deleteButton.addEventListener("click", () => eliminarEvento(evento.id));

    return item;
}

function renderizarEventos() {
    const listaFiltrada = obtenerEventosFiltrados();
    eventList.innerHTML = "";

    if (listaFiltrada.length === 0) {
        eventList.innerHTML = `<li class="event-card"><p class="event-description">Aún no hay eventos que coincidan con los filtros. Agrega un evento o ajusta las fechas.</p></li>`;
        actualizarResumen();
        return;
    }

    listaFiltrada.forEach(evento => eventList.appendChild(crearTarjetaEvento(evento)));
    actualizarResumen();
}

function limpiarFormulario() {
    eventForm.reset();
    editingId = null;
    submitButton.textContent = "Agregar evento";
    cancelEditButton.classList.add("hidden");
}

function iniciarEdicion(id) {
    const evento = eventos.find(item => item.id === id);
    if (!evento) return;

    editingId = id;
    titleInput.value = evento.title;
    dateInput.value = evento.date;
    descriptionInput.value = evento.description;
    submitButton.textContent = "Guardar cambios";
    cancelEditButton.classList.remove("hidden");
    titleInput.focus();
}

function eliminarEvento(id) {
    const confirmacion = confirm("¿Deseas eliminar este evento?");
    if (!confirmacion) return;

    eventos = eventos.filter(evento => evento.id !== id);
    guardarEventos();
    renderizarEventos();
}

function validarFormulario() {
    if (!eventForm.checkValidity()) {
        eventForm.reportValidity();
        return false;
    }

    const descripcionValida = descriptionInput.value.trim().length >= 10;
    if (!descripcionValida) {
        alert("La descripción debe tener al menos 10 caracteres.");
        descriptionInput.focus();
        return false;
    }

    if (new Date(dateInput.value) < new Date("1900-01-01")) {
        alert("Selecciona una fecha válida.");
        dateInput.focus();
        return false;
    }

    return true;
}

function guardarEvento(eventoNuevo) {
    if (editingId) {
        eventos = eventos.map(evento => evento.id === editingId ? { ...evento, ...eventoNuevo } : evento);
    } else {
        eventos.push({ id: Date.now(), ...eventoNuevo });
    }

    guardarEventos();
    renderizarEventos();
    limpiarFormulario();
}

function generarAgendaPDF() {
    const listaFiltrada = obtenerEventosFiltrados();
    const fechaDesde = filterFrom.value;
    const fechaHasta = filterTo.value;
    const eventosParaPDF = listaFiltrada.filter(evento => evento.date);

    if (eventosParaPDF.length === 0) {
        alert("No hay eventos para exportar. Ajusta el filtro o agrega un evento.");
        return;
    }

    let jsPDF = window.jspdf?.jsPDF || window.jsPDF || window.jspdf;
    if (jsPDF && jsPDF.jsPDF) jsPDF = jsPDF.jsPDF;
    if (typeof jsPDF !== "function") {
        alert("No se pudo cargar la biblioteca de PDF.");
        return;
    }

    const doc = new jsPDF({ unit: "pt", format: "letter" });
    const margin = 40;
    const width = doc.internal.pageSize.getWidth();
    let y = 72;

    const titulo = "Agenda de Eventos";
    const rango = fechaDesde && fechaHasta
        ? `Del ${formatearFecha(fechaDesde)} al ${formatearFecha(fechaHasta)}`
        : fechaDesde
            ? `Desde ${formatearFecha(fechaDesde)}`
            : fechaHasta
                ? `Hasta ${formatearFecha(fechaHasta)}`
                : `Fecha de exportación: ${new Date().toLocaleDateString("es-ES")}`;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text(titulo, margin, y);
    y += 26;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.setTextColor(114, 28, 36);
    doc.text(rango, margin, y);
    y += 26;
    doc.setLineWidth(0.7);
    doc.setDrawColor(139, 0, 0);
    doc.line(margin, y, width - margin, y);
    y += 28;

    eventosParaPDF.forEach((evento, index) => {
        if (y > 720) {
            doc.addPage();
            y = margin;
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.text(`${index + 1}. ${evento.title}`, margin, y);
        y += 20;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(11);
        doc.text(`Fecha: ${formatearFecha(evento.date)}`, margin, y);
        y += 18;
        doc.text("Descripción:", margin, y);
        y += 16;

        const descripcion = evento.description;
        const fragmentos = doc.splitTextToSize(descripcion, width - margin * 2);
        doc.text(fragmentos, margin, y);
        y += fragmentos.length * 14 + 16;

        doc.setDrawColor(165, 42, 42);
        doc.setLineWidth(0.4);
        doc.line(margin, y, width - margin, y);
        y += 24;
    });

    doc.save(`agenda-eventos-${new Date().toISOString().slice(0, 10)}.pdf`);
}

function inicializarEventos() {
    renderizarEventos();

    eventForm.addEventListener("submit", event => {
        event.preventDefault();
        if (!validarFormulario()) return;

        guardarEvento({
            title: titleInput.value.trim(),
            date: dateInput.value,
            description: descriptionInput.value.trim()
        });
    });

    cancelEditButton.addEventListener("click", limpiarFormulario);
    filterFrom.addEventListener("change", renderizarEventos);
    filterTo.addEventListener("change", renderizarEventos);
    exportPdfButton.addEventListener("click", generarAgendaPDF);
}

inicializarEventos();
