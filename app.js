// =============================================================================
// CONFIGURACIÓN DE URL DE FIREBASE (Lectura y Guardado directo)
// =============================================================================
const FIREBASE_BASE_URL = 'https://inventario-c0800-default-rtdb.firebaseio.com/';
const FIREBASE_JSON_URL = `${FIREBASE_BASE_URL}.json`;

let listaEquipos = [];

// =============================================================================
// NAVEGACIÓN ENTRE PESTAÑAS (Vinculada globalmente a window)
// =============================================================================
window.cambiarVentana = function(e, ventanaId) {
    document.querySelectorAll('.window-panel').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.menu-btn').forEach(b => b.classList.remove('active'));

    const ventanaActiva = document.getElementById(ventanaId);
    if (ventanaActiva) {
        ventanaActiva.classList.add('active');
    }

    // Si el cambio viene desde un clic en el menú, activa ese botón
    if (e && e.currentTarget) {
        e.currentTarget.classList.add('active');
    } else {
        // Si el cambio es automático por código, buscamos el botón correspondiente
        const botonMenu = document.querySelector(`button[onclick*="${ventanaId}"]`);
        if (botonMenu) botonMenu.classList.add('active');
    }
};

// =============================================================================
// CARGA DE DATOS MEDIANTE FETCH
// =============================================================================
async function cargarDatosFirebase() {
    try {
        const response = await fetch(FIREBASE_JSON_URL);
        if (!response.ok) throw new Error(`Error: ${response.status}`);

        const data = await response.json();
        listaEquipos = [];

        if (data) {
            const items = Array.isArray(data) ? data : Object.values(data);
            // Filtramos elementos nulos y nos aseguramos de que conserven su estructura
            listaEquipos = items.filter(e => e !== null && typeof e === 'object');
        }

        // Setea el ID sugerido (la cantidad actual + 1)
        const pcIdInput = document.getElementById('pc-id');
        if (pcIdInput) {
            pcIdInput.value = listaEquipos.length + 1;
        }

        // Renderizamos las tablas completas inicialmente
        llenarTabla(listaEquipos, '#tabla-inventario-java tbody');
        llenarTabla(listaEquipos, '#tabla-buscador-java tbody');

    } catch (error) {
        console.error('Error al traer datos desde Firebase:', error);
        const mensajeError = `<tr><td colspan="19" style="text-align:center; color:#dc2626; padding:24px;">Error al conectar con Firebase: ${error.message}</td></tr>`;

        const tbodyInv = document.querySelector('#tabla-inventario-java tbody');
        const tbodyBus = document.querySelector('#tabla-buscador-java tbody');
        if (tbodyInv) tbodyInv.innerHTML = mensajeError;
        if (tbodyBus) tbodyBus.innerHTML = mensajeError;
    }
}

// =============================================================================
// ESCUCHA DE EVENTOS E INICIALIZACIÓN
// =============================================================================
document.addEventListener('DOMContentLoaded', () => {
    cargarDatosFirebase();

    // Función interna para procesar el filtrado en base a un texto
    function aplicarFiltro(texto) {
        const filtro = texto.toUpperCase().trim();

        if (filtro === "") {
            llenarTabla(listaEquipos, '#tabla-inventario-java tbody');
            llenarTabla(listaEquipos, '#tabla-buscador-java tbody');
            return;
        }

        const filtrados = listaEquipos.filter(p => {
            const area = p["Área Asignación"] ? String(p["Área Asignación"]).toUpperCase() : "";
            const base = p["BASE"] ? String(p["BASE"]).toUpperCase() : "";
            return area.includes(filtro) || base.includes(filtro);
        });

        llenarTabla(filtrados, '#tabla-inventario-java tbody');
        llenarTabla(filtrados, '#tabla-buscador-java tbody');
    }

    // Escuchamos de forma independiente a ambos inputs usando selectores de clase/id combinados
    const inputsBusqueda = document.querySelectorAll('#input-busqueda');
    inputsBusqueda.forEach(input => {
        input.addEventListener('input', (e) => {
            // Sincronizamos el texto en ambos inputs para que no se desfases al cambiar de pestaña
            inputsBusqueda.forEach(i => i.value = e.target.value);
            aplicarFiltro(e.target.value);
        });
    });

    // Formulario de registro (Guardado / Modificación mediante FETCH PUT)
    const formulario = document.getElementById('form-java-clon');
    if (formulario) {
        formulario.addEventListener('submit', async (e) => {
            e.preventDefault();
            const currentId = document.getElementById('pc-id').value;

            const equipoPayload = {
                "ID": parseInt(currentId),
                "Marca": document.getElementById('pc-marca').value.toUpperCase(),
                "Modelo": document.getElementById('pc-modelo').value,
                "Procesador": document.getElementById('pc-procesador').value,
                "Motherboard": document.getElementById('pc-motherboard').value || "S/D",
                "N° de Serie": document.getElementById('pc-n-serie').value,
                "Monitor": document.getElementById('pc-monitor').value.toUpperCase(),
                "Marca Monitor": document.getElementById('pc-marca-monitor').value || "NO",
                "Modelo Monitor": document.getElementById('pc-modelo-monitor').value || "NO",
                "N° de Serie Monitor": document.getElementById('pc-serie-monitor').value || "NO",
                "Disco": document.getElementById('pc-disco').value,
                "Disco 2": document.getElementById('pc-disco2').value || "NO",
                "Ram": document.getElementById('pc-ram').value,
                "Parlantes": document.getElementById('pc-parlantes').value.toUpperCase(),
                "Placa Wifi": document.getElementById('pc-wifi').value.toUpperCase(),
                "Área Asignación": document.getElementById('pc-area').value.toUpperCase(),
                "BAC": document.getElementById('pc-bac').value || "S/N",
                "MAC": document.getElementById('pc-mac').value.toUpperCase(),
                "BASE": document.getElementById('pc-base').value.toUpperCase()
            };

            try {
                // Al usar PUT apuntando a 'currentId.json', si el ID ya existe lo sobrescribe (modifica)
                // y si no existe, lo crea como nuevo. ¡Perfecto para tu flujo!
                const saveResponse = await fetch(`${FIREBASE_BASE_URL}${currentId}.json`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(equipoPayload)
                });

                if (!saveResponse.ok) throw new Error("No se pudo guardar el registro");

                alert(`¡Equipo N° ${currentId} procesado de manera exitosa!`);
                formulario.reset();

                // Limpiamos los buscadores al guardar para ver el dato fresco
                inputsBusqueda.forEach(i => i.value = "");

                await cargarDatosFirebase();
                window.cambiarVentana(null, 'ventana-inventario');

            } catch (err) {
                alert('Error al guardar en Firebase: ' + err.message);
            }
        });
    }

    // Botón de Limpieza del formulario
    const btnClear = document.getElementById('btn-clear-form');
    if (btnClear) {
        btnClear.addEventListener('click', () => {
            if (formulario) formulario.reset();
            const pcIdInput = document.getElementById('pc-id');
            if (pcIdInput) pcIdInput.value = listaEquipos.length + 1;
        });
    }
});

// =============================================================================
// FUNCIÓN DE RENDERIZADO DE FILAS CON EVENTO DE SELECCIÓN (CLIC PARA EDITAR)
// =============================================================================
function llenarTabla(datos, selectorTbody) {
    const tbody = document.querySelector(selectorTbody);
    if (!tbody) return;

    tbody.innerHTML = '';

    if (datos.length === 0) {
        tbody.innerHTML = `<tr><td colspan="19" style="text-align:center; color:#64748b; padding:24px;">No se encontraron registros que coincidan.</td></tr>`;
        return;
    }

    datos.forEach(p => {
        const row = document.createElement('tr');
        // Agregamos un puntero visual en el CSS para saber que es cliqueable
        row.style.cursor = 'pointer';
        row.title = "Hacé clic para editar este equipo";

        row.innerHTML = `
            <td> <strong>${p["ID"] || ''}</strong></td>
            <td>${p["Marca"] || ''}</td>
            <td>${p["Modelo"] || ''}</td>
            <td>${p["Procesador"] || ''}</td>
            <td>${p["Motherboard"] || ''}</td>
            <td>${p["N° de Serie"] || ''}</td>
            <td>${p["Monitor"] || ''}</td>
            <td>${p["Marca Monitor"] || ''}</td>
            <td>${p["Modelo Monitor"] || ''}</td>
            <td>${p["N° de Serie Monitor"] || ''}</td>
            <td>${p["Disco"] || ''}</td>
            <td>${p["Disco 2"] || ''}</td>
            <td>${p["Ram"] || ''}</td>
            <td>${p["Parlantes"] || ''}</td>
            <td>${p["Placa Wifi"] || ''}</td>
            <td>${p["Área Asignación"] || ''}</td>
            <td>${p["BAC"] || ''}</td>
            <td>${p["MAC"] || ''}</td>
            <td>${p["BASE"] || ''}</td>
        `;

        // Al hacer clic en la fila, cargamos los inputs y lo mandamos a la ventana de ingreso
        row.addEventListener('click', () => {
            document.getElementById('pc-id').value = p["ID"] || '';
            document.getElementById('pc-marca').value = p["Marca"] || '';
            document.getElementById('pc-modelo').value = p["Modelo"] || '';
            document.getElementById('pc-procesador').value = p["Procesador"] || '';
            document.getElementById('pc-motherboard').value = p["Motherboard"] === "S/D" ? "" : (p["Motherboard"] || '');
            document.getElementById('pc-n-serie').value = p["N° de Serie"] || '';
            document.getElementById('pc-monitor').value = p["Monitor"] || '';
            document.getElementById('pc-marca-monitor').value = p["Marca Monitor"] === "NO" ? "" : (p["Marca Monitor"] || '');
            document.getElementById('pc-modelo-monitor').value = p["Modelo Monitor"] === "NO" ? "" : (p["Modelo Monitor"] || '');
            document.getElementById('pc-serie-monitor').value = p["N° de Serie Monitor"] === "NO" ? "" : (p["N° de Serie Monitor"] || '');
            document.getElementById('pc-disco').value = p["Disco"] || '';
            document.getElementById('pc-disco2').value = p["Disco 2"] === "NO" ? "" : (p["Disco 2"] || '');
            document.getElementById('pc-ram').value = p["Ram"] || '';
            document.getElementById('pc-parlantes').value = p["Parlantes"] || '';
            document.getElementById('pc-wifi').value = p["Placa Wifi"] || '';
            document.getElementById('pc-area').value = p["Área Asignación"] || '';
            document.getElementById('pc-bac').value = p["BAC"] === "S/N" ? "" : (p["BAC"] || '');
            document.getElementById('pc-mac').value = p["MAC"] || '';
            document.getElementById('pc-base').value = p["BASE"] || '';

            // Lo redirigimos automáticamente a la solapa de Ingreso de Datos
            window.cambiarVentana(null, 'ventana-ingreso');
        });

        tbody.appendChild(row);
    });
}