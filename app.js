// =============================================================================
// CONFIGURACIÓN DE URL DE FIREBASE (Lectura y Guardado directo)
// =============================================================================
const FIREBASE_BASE_URL = 'https://inventario-c0800-default-rtdb.firebaseio.com/';
const FIREBASE_JSON_URL = `${FIREBASE_BASE_URL}.json`;
const FIREBASE_STOCK_URL = `${FIREBASE_BASE_URL}ingresos_stock.json`;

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

    if (e && e.currentTarget) {
        e.currentTarget.classList.add('active');
    } else {
        const botonMenu = document.querySelector(`button[onclick*="${ventanaId}"]`);
        if (botonMenu) botonMenu.classList.add('active');
    }
};

// =============================================================================
// CARGA DE DATOS MEDIANTE FETCH (EQUIPOS)
// =============================================================================
async function cargarDatosFirebase() {
    try {
        const response = await fetch(FIREBASE_JSON_URL);
        if (!response.ok) throw new Error(`Error: ${response.status}`);

        const data = await response.json();
        listaEquipos = [];

        if (data) {
            // Excluimos la rama 'ingresos_stock' para no mezclarla con las computadoras
            let items = [];
            if (Array.isArray(data)) {
                items = data;
            } else if (typeof data === 'object') {
                const copiaData = { ...data };
                delete copiaData.ingresos_stock;
                items = Object.values(copiaData);
            }
            listaEquipos = items.filter(e => e !== null && typeof e === 'object');
        }

        const pcIdInput = document.getElementById('pc-id');
        if (pcIdInput) {
            pcIdInput.value = listaEquipos.length + 1;
        }

        llenarTabla(listaEquipos, '#tabla-inventario-java tbody');

    } catch (error) {
        console.error('Error al traer datos desde Firebase:', error);
        const mensajeError = `<tr><td colspan="19" style="text-align:center; color:#dc2626; padding:24px;">Error al conectar con Firebase: ${error.message}</td></tr>`;
        const tbodyInv = document.querySelector('#tabla-inventario-java tbody');
        if (tbodyInv) tbodyInv.innerHTML = mensajeError;
    }
}

// =============================================================================
// CARGA Y GESTIÓN DE REMITOS Y ASIGNACIÓN DE STOCK
// =============================================================================
async function cargarStockFirebase() {
    try {
        const response = await fetch(FIREBASE_STOCK_URL);
        if (!response.ok) throw new Error(`Error: ${response.status}`);

        const data = await response.json();
        const tbody = document.querySelector('#tabla-stock-firebase tbody');
        if (!tbody) return;

        tbody.innerHTML = '';

        if (!data) {
            tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:#64748b; padding:24px;">No hay movimientos de stock registrados aún. Completá el formulario de arriba para agregar uno.</td></tr>`;
            return;
        }

        const listaStock = Object.values(data);
        listaStock.reverse();

        listaStock.forEach(item => {
            const row = document.createElement('tr');
            row.innerHTML = `
               <td><span style="background-color: #e2e8f0; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: 600;">${item.origen || 'BASE PIEDRAS-SISTEMAS'}</span></td>
                               <td><strong>${item.producto || ''}</strong></td>
                               <td>${item.cantidad || 0}</td>
                               <td>${item.Nomenclatura || 0}</td>
                               <td>${item.area || ''}</td>
                               <td>${item.base_comuna || ''}</td>
                               <td>${item.fecha || ''}</td>
            `;
            tbody.appendChild(row);
        });

    } catch (error) {
        console.error('Error al cargar movimientos de stock:', error);
    }
}

// =============================================================================
// ESCUCHA DE EVENTOS E INICIALIZACIÓN
// =============================================================================
document.addEventListener('DOMContentLoaded', () => {
    cargarDatosFirebase();
    cargarStockFirebase();

    function aplicarFiltro(texto) {
        const filtro = texto.toUpperCase().trim();

        if (filtro === "") {
            llenarTabla(listaEquipos, '#tabla-inventario-java tbody');
            return;
        }

        const filtrados = listaEquipos.filter(p => {
            const area = p["Área Asignación"] ? String(p["Área Asignación"]).toUpperCase() : "";
            const base = p["BASE"] ? String(p["BASE"]).toUpperCase() : "";
            return area.includes(filtro) || base.includes(filtro);
        });

        llenarTabla(filtrados, '#tabla-inventario-java tbody');
    }

    const inputsBusqueda = document.querySelectorAll('#input-busqueda');
    inputsBusqueda.forEach(input => {
        input.addEventListener('input', (e) => {
            inputsBusqueda.forEach(i => i.value = e.target.value);
            aplicarFiltro(e.target.value);
        });
    });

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
                const saveResponse = await fetch(`${FIREBASE_BASE_URL}${currentId}.json`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(equipoPayload)
                });

                if (!saveResponse.ok) throw new Error("No se pudo guardar el registro");

                alert(`¡Equipo N° ${currentId} procesado de manera exitosa!`);
                formulario.reset();
                inputsBusqueda.forEach(i => i.value = "");

                await cargarDatosFirebase();
                window.cambiarVentana(null, 'ventana-inventario');

            } catch (err) {
                alert('Error al guardar en Firebase: ' + err.message);
            }
        });
    }

    const btnClear = document.getElementById('btn-clear-form');
    if (btnClear) {
        btnClear.addEventListener('click', () => {
            if (formulario) formulario.reset();
            const pcIdInput = document.getElementById('pc-id');
            if (pcIdInput) pcIdInput.value = listaEquipos.length + 1;
        });
    }

    const formStock = document.getElementById('form-stock');
    if (formStock) {
        formStock.addEventListener('submit', async (e) => {
            e.preventDefault();

            const stockPayload = {
                        origen: "BASE PIEDRAS/SISTEMAS",
                        producto: document.getElementById('stock-producto').value,
                        cantidad: parseInt(document.getElementById('stock-cantidad').value),
                        nomenclatura: document.getElementById('stock-nomenclatura').value.toUpperCase(),
                        area: document.getElementById('stock-area').value.toUpperCase(),
                        base_comuna: document.getElementById('stock-base-comuna').value.toUpperCase(),
                        fecha: new Date().toLocaleString('es-AR')
            };

            try {
                const saveResponse = await fetch(FIREBASE_STOCK_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(stockPayload)
                });

                if (!saveResponse.ok) throw new Error("No se pudo registrar el ingreso");

                alert("¡Ingreso y asignación de stock guardados exitosamente!");
                formStock.reset();
                await cargarStockFirebase();

            } catch (err) {
                alert('Error al guardar movimiento de stock en Firebase: ' + err.message);
            }
        });
    }
});

// =============================================================================
// FUNCIÓN DE RENDERIZADO DE FILAS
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

            window.cambiarVentana(null, 'ventana-ingreso');
        });

        tbody.appendChild(row);
    });
}