// ===============================================================================
// SISTEMA GESTIÓN DE CRÉDITOS - SPA REFACTORIZADO ESTABLE
// ===============================================================================

console.log('💻 [INIT] Script iniciando...');

// ===============================================================================
// VARIABLES GLOBALES
// ===============================================================================
let clientes = []; // [{id, nombre, movimientos: [{id, fecha, tipo, producto, cantidad, precioUnitario, credito, pagos}]}]
let clienteActual = null;
let vistaActual = 'inicio';

// Referencias al DOM
let vistaInicio, vistaDetalle;
let clienteSearch, buscadorDropdown, listaBuscador, seleccionarClienteBtn, clearSearch;
let formNuevoCliente, importBtn, refreshBtn, excelInput;
let volverBtn, nombreClienteDetalle, formNuevoCredito;
let movimientosTableBody, totalCreditos, totalPagos, saldoPendiente;
let pagarBtn;

// ===============================================================================
// INICIALIZACIÓN
// ===============================================================================
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 [INIT] ========== INICIALIZANDO SPA ==========');
    
    // Referencias DOM
    vistaInicio = document.getElementById('vista-inicio');
    vistaDetalle = document.getElementById('vista-detalle');
    clienteSearch = document.getElementById('clienteSearch');
    buscadorDropdown = document.getElementById('buscador-dropdown');
    listaBuscador = document.getElementById('lista-buscador');
    seleccionarClienteBtn = document.getElementById('seleccionarClienteBtn');
    clearSearch = document.getElementById('clearSearch');
    formNuevoCliente = document.getElementById('formNuevoCliente');
    importBtn = document.getElementById('importBtn');
    refreshBtn = document.getElementById('refreshBtn');
    excelInput = document.getElementById('excel-input');
    volverBtn = document.getElementById('volverBtn');
    nombreClienteDetalle = document.getElementById('nombreClienteDetalle');
    formNuevoCredito = document.getElementById('formNuevoCredito');
    movimientosTableBody = document.getElementById('movimientosTableBody');
    totalCreditos = document.getElementById('totalCreditos');
    totalPagos = document.getElementById('totalPagos');
    saldoPendiente = document.getElementById('saldoPendiente');
    pagarBtn = document.getElementById('pagarBtn');
    
    // Validación
    if (!vistaInicio || !vistaDetalle) {
        console.error('❌ CRITICO: Vistas no encontradas');
        return;
    }
    
    // Cargar datos
    cargarDatos();
    
    // Configurar eventos
    configurarEventos();
    
    // Actualizar datalist
    actualizarClientesList();
    
    // Fechas por defecto = hoy
    document.getElementById('fechaClienteCredito').valueAsDate = new Date();
    document.getElementById('fechaCredito').valueAsDate = new Date();
    
    console.log('✅ [INIT] SPA Inicializada\n');
});

// ===============================================================================
// UTILIDADES - FORMATO Y LIMPIEZA
// ===============================================================================

/**
 * Limpia un valor monetario eliminando símbolos
 */
function limpiarMonto(valor) {
    if (valor === null || valor === undefined) return 0;
    const str = String(valor).replace(/[S\/,\s]/g, '').trim();
    const num = parseFloat(str);
    return isNaN(num) ? 0 : num;
}

/**
 * Valida que un número sea válido
 */
function validarNumero(valor) {
    const num = limpiarMonto(valor);
    return isNaN(num) ? 0 : Math.max(0, num);
}

/**
 * Formatea un número como moneda peruana
 */
function formatearMoneda(valor) {
    const num = limpiarMonto(valor);
    return 'S/ ' + num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * Convierte fecha ISO a DD/MM/YYYY
 */
function convertirFecha(fechaISO) {
    if (!fechaISO) return '';
    const [año, mes, día] = fechaISO.split('-');
    return `${día}/${mes}/${año}`;
}

/**
 * Obtiene la fecha actual en DD/MM/YYYY
 */
function fechaHoy() {
    const today = new Date();
    const día = String(today.getDate()).padStart(2, '0');
    const mes = String(today.getMonth() + 1).padStart(2, '0');
    const año = today.getFullYear();
    return `${día}/${mes}/${año}`;
}

/**
 * Convierte fecha de Excel a DD/MM/YYYY
 */
function convertirFechaExcel(valor) {
    if (!valor) return '';
    
    if (typeof valor === 'number') {
        const fecha = new Date((valor - 25569) * 86400 * 1000);
        const día = String(fecha.getDate()).padStart(2, '0');
        const mes = String(fecha.getMonth() + 1).padStart(2, '0');
        const año = fecha.getFullYear();
        return `${día}/${mes}/${año}`;
    }
    
    return String(valor).trim();
}

// ===============================================================================
// EVENTOS
// ===============================================================================

function configurarEventos() {
    console.log('🔘 [EVENTS] Configurando eventos...');
    
    // ===== VISTA INICIO =====
    
    // Buscador Dropdown Moderno
    if (clienteSearch) {
        clienteSearch.addEventListener('input', () => {
            const valor = String(clienteSearch.value || '').trim().toLowerCase();
            
            if (!valor) {
                buscadorDropdown.style.display = 'none';
                return;
            }
            
            const clientesFiltrados = clientes.filter(c => 
                c.nombre.toLowerCase().includes(valor)
            );
            
            if (clientesFiltrados.length === 0) {
                buscadorDropdown.style.display = 'none';
                return;
            }
            
            listaBuscador.innerHTML = '';
            clientesFiltrados.forEach(cliente => {
                const li = document.createElement('li');
                li.textContent = cliente.nombre;
                li.addEventListener('click', () => {
                    clienteSearch.value = '';
                    buscadorDropdown.style.display = 'none';
                    mostrarVistaDetalle(cliente);
                });
                listaBuscador.appendChild(li);
            });
            
            buscadorDropdown.style.display = 'block';
        });
        
        // Cerrar dropdown al hacer click fuera
        document.addEventListener('click', (e) => {
            if (e.target !== clienteSearch && !buscadorDropdown.contains(e.target)) {
                buscadorDropdown.style.display = 'none';
            }
        });
    }
    
    // Seleccionar cliente con botón
    if (seleccionarClienteBtn) {
        seleccionarClienteBtn.addEventListener('click', () => {
            const nombre = String(clienteSearch.value || '').trim().toLowerCase();
            if (!nombre) {
                alert('❌ Por favor ingresa el nombre del cliente');
                return;
            }
            const cliente = clientes.find(c => c.nombre.toLowerCase() === nombre);
            if (cliente) {
                clienteSearch.value = '';
                buscadorDropdown.style.display = 'none';
                mostrarVistaDetalle(cliente);
            } else {
                alert('❌ Cliente no encontrado');
            }
        });
    }
    
    // Limpiar búsqueda
    if (clearSearch) {
        clearSearch.addEventListener('click', () => {
            clienteSearch.value = '';
            buscadorDropdown.style.display = 'none';
            clienteSearch.focus();
        });
    }
    
    // Formulario nuevo cliente
    if (formNuevoCliente) {
        formNuevoCliente.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const nombre = String(document.getElementById('nombreCliente').value || '').trim();
            const fecha = String(document.getElementById('fechaClienteCredito').value || '').trim();
            const producto = String(document.getElementById('productoClienteCredito').value || '').trim();
            const cantidad = validarNumero(document.getElementById('cantidadClienteCredito').value);
            const precioUnitario = limpiarMonto(document.getElementById('precioClienteCredito').value);
            const observaciones = String(document.getElementById('observacionesClienteCredito').value || '').trim();
            
            if (!nombre || !fecha || !producto || cantidad <= 0 || precioUnitario <= 0) {
                alert('❌ Completa todos los campos correctamente');
                return;
            }
            
            if (clientes.find(c => c.nombre.toLowerCase() === nombre.toLowerCase())) {
                alert('❌ El cliente ya existe');
                return;
            }
            
            const credito = cantidad * precioUnitario;
            
            const nuevoCliente = {
                id: Date.now(),
                nombre: nombre,
                movimientos: [{
                    id: Date.now() + 1,
                    fecha: convertirFecha(fecha),
                    tipo: 'CREDITO',
                    producto: producto,
                    cantidad: cantidad,
                    precioUnitario: precioUnitario,
                    credito: credito,
                    pagos: 0,
                    observaciones: observaciones
                }]
            };
            
            clientes.push(nuevoCliente);
            guardarDatos();
            actualizarClientesList();
            
            formNuevoCliente.reset();
            document.getElementById('fechaClienteCredito').valueAsDate = new Date();
            document.getElementById('cantidadClienteCredito').value = 1;
            
            alert(`✅ Cliente "${nombre}" creado con crédito de ${formatearMoneda(credito)}`);
            mostrarVistaDetalle(nuevoCliente);
        });
    }
    
    // Importar Excel
    if (importBtn) {
        importBtn.addEventListener('click', () => {
            excelInput.click();
        });
    }
    
    // Archivo Excel
    if (excelInput) {
        excelInput.addEventListener('change', (e) => {
            if (e.target.files[0]) {
                procesarArchivoExcel(e.target.files[0]);
            }
            e.target.value = '';
        });
    }
    
    // Limpiar todo
    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => {
            if (confirm('⚠️ ¿BORRAR todos los datos?')) {
                clientes = [];
                clienteActual = null;
                guardarDatos();
                actualizarClientesList();
                mostrarVistaInicio();
                alert('✅ Base de datos limpiada');
            }
        });
    }
    
    // ===== VISTA DETALLE =====
    
    // Volver
    if (volverBtn) {
        volverBtn.addEventListener('click', () => {
            mostrarVistaInicio();
        });
    }
    
    // Botón Pagar Global
    if (pagarBtn) {
        pagarBtn.addEventListener('click', () => {
            if (!clienteActual || !clienteActual.movimientos) return;
            
            const creditosPendientes = clienteActual.movimientos
                .filter(m => m.tipo === 'CREDITO')
                .map(m => {
                    const pagosTotales = clienteActual.movimientos
                        .filter(x => x.tipo === 'ABONO' && x.creditoId === m.id)
                        .reduce((sum, x) => sum + x.pagos, 0);
                    return { ...m, pagosPendientes: m.credito - pagosTotales };
                })
                .filter(m => m.pagosPendientes > 0);
            
            if (creditosPendientes.length === 0) {
                alert('✅ No hay créditos pendientes de pago');
                return;
            }
            
            const totalPendiente = creditosPendientes.reduce((sum, m) => sum + m.pagosPendientes, 0);
            
            const monto = prompt(
                `💳 REGISTRAR PAGO\n\nTotal pendiente: ${formatearMoneda(totalPendiente)}\n\nIngresa el monto a pagar:`,
                ''
            );
            
            if (monto === null) return;
            
            const montoPago = limpiarMonto(monto);
            
            if (montoPago <= 0) {
                alert('❌ Monto inválido');
                return;
            }
            
            if (montoPago > totalPendiente) {
                alert(`❌ El monto no puede ser mayor a ${formatearMoneda(totalPendiente)}`);
                return;
            }
            
            const abono = {
                id: Date.now(),
                fecha: fechaHoy(),
                tipo: 'ABONO',
                producto: 'ABONO A CUENTA',
                cantidad: 0,
                precioUnitario: 0,
                credito: 0,
                pagos: montoPago,
                creditoId: null,
                observaciones: ''
            };
            
            clienteActual.movimientos.push(abono);
            
            guardarDatos();
            renderizarMovimientos();
            
            alert(`✅ Abono de ${formatearMoneda(montoPago)} registrado`);
        });
    }
    
    // Formulario agregar crédito
    if (formNuevoCredito) {
        formNuevoCredito.addEventListener('submit', (e) => {
            e.preventDefault();
            
            if (!clienteActual) {
                alert('❌ No hay cliente seleccionado');
                return;
            }
            
            const fecha = String(document.getElementById('fechaCredito').value || '').trim();
            const producto = String(document.getElementById('productoCredito').value || '').trim();
            const cantidad = validarNumero(document.getElementById('cantidadCredito').value);
            const precioUnitario = limpiarMonto(document.getElementById('precioCredito').value);
            const observaciones = String(document.getElementById('observacionesCredito').value || '').trim();
            
            if (!fecha || !producto || cantidad <= 0 || precioUnitario <= 0) {
                alert('❌ Completa todos los campos');
                return;
            }
            
            const credito = cantidad * precioUnitario;
            
            const nuevoMovimiento = {
                id: Date.now(),
                fecha: convertirFecha(fecha),
                tipo: 'CREDITO',
                producto: producto,
                cantidad: cantidad,
                precioUnitario: precioUnitario,
                credito: credito,
                pagos: 0,
                observaciones: observaciones
            };
            
            clienteActual.movimientos.push(nuevoMovimiento);
            guardarDatos();
            
            formNuevoCredito.reset();
            document.getElementById('fechaCredito').valueAsDate = new Date();
            document.getElementById('cantidadCredito').value = 1;
            
            renderizarMovimientos();
            alert('✅ Crédito registrado');
        });
    }
    
    // Delegación: botones eliminar
    document.addEventListener('click', (e) => {
        if (e.target && e.target.classList.contains('btn-eliminar')) {
            const movimientoId = parseInt(e.target.getAttribute('data-id'));
            if (movimientoId && clienteActual) {
                eliminarMovimiento(movimientoId);
            }
        }
    });
    
    console.log('✅ [EVENTS] Eventos configurados');
}

// ===============================================================================
// VISTAS (SPA)
// ===============================================================================

function mostrarVistaInicio() {
    console.log('📱 [VISTA] Mostrando Vista Inicio');
    vistaInicio.classList.remove('vista-oculta');
    vistaInicio.classList.add('vista-activa');
    vistaDetalle.classList.remove('vista-activa');
    vistaDetalle.classList.add('vista-oculta');
    vistaActual = 'inicio';
    clienteActual = null;
}

function mostrarVistaDetalle(cliente) {
    console.log(`📱 [VISTA] Mostrando Vista Detalle para ${cliente.nombre}`);
    clienteActual = cliente;
    vistaActual = 'detalle';
    
    nombreClienteDetalle.textContent = `Cliente: ${cliente.nombre}`;
    
    vistaInicio.classList.remove('vista-activa');
    vistaInicio.classList.add('vista-oculta');
    vistaDetalle.classList.add('vista-activa');
    vistaDetalle.classList.remove('vista-oculta');
    
    renderizarMovimientos();
    
    if (formNuevoCredito) {
        formNuevoCredito.reset();
        document.getElementById('fechaCredito').valueAsDate = new Date();
        document.getElementById('cantidadCredito').value = 1;
    }
}

// ===============================================================================
// RENDERIZADO
// ===============================================================================

function renderizarMovimientos() {
    console.log(`📋 [RENDER] Renderizando para ${clienteActual.nombre}`);
    
    if (!movimientosTableBody) return;
    movimientosTableBody.innerHTML = '';
    
    if (!clienteActual.movimientos || clienteActual.movimientos.length === 0) {
        recalcularTotales();
        return;
    }
    
    clienteActual.movimientos.forEach((mov, index) => {
        const fila = document.createElement('tr');
        fila.setAttribute('data-id', mov.id);
        
        const esCredito = mov.tipo === 'CREDITO';
        
        // Calcular saldo del crédito
        let pagosTotales = 0;
        if (esCredito) {
            pagosTotales = clienteActual.movimientos
                .filter(m => m.tipo === 'ABONO' && m.creditoId === mov.id)
                .reduce((sum, m) => sum + m.pagos, 0);
        }
        
        // Aplicar clase de fondo para ABONOs
        if (!esCredito) {
            fila.style.backgroundColor = '#E8F5E9';
        } else if (index % 2 === 0) {
            fila.style.backgroundColor = '#f8f9fa';
        }
        
        // Crear celdas de forma programática para mejor control
        // Celda 1: Fecha
        let celda = fila.appendChild(document.createElement('td'));
        celda.textContent = mov.fecha;
        celda.className = 'celda-centrada';
        
        // Celda 2: Producto (ALINEADA A LA IZQUIERDA)
        celda = fila.appendChild(document.createElement('td'));
        celda.textContent = mov.producto;
        celda.className = 'celda-izquierda';
        
        // Celda 3: Cantidad
        celda = fila.appendChild(document.createElement('td'));
        celda.textContent = (mov.tipo === 'CREDITO') ? mov.cantidad : '-';
        celda.className = 'celda-centrada';
        
        // Celda 4: Precio Unitario
        celda = fila.appendChild(document.createElement('td'));
        celda.textContent = (mov.tipo === 'CREDITO') ? formatearMoneda(mov.precioUnitario) : '-';
        celda.className = 'celda-centrada';
        
        // Celda 5: Crédito
        celda = fila.appendChild(document.createElement('td'));
        celda.textContent = (mov.tipo === 'CREDITO') ? formatearMoneda(mov.credito) : '-';
        celda.className = 'celda-centrada';
        
        // Celda 6: Pagos/Abonos
        // Para ABONOs: mostrar el monto del abono (mov.pagos)
        // Para CRÉDITOs: mostrar la suma de pagos asociados (pagosTotales)
        celda = fila.appendChild(document.createElement('td'));
        celda.textContent = (mov.tipo === 'ABONO') ? formatearMoneda(mov.pagos) : formatearMoneda(pagosTotales);
        celda.className = 'celda-centrada';
        
        // Celda 7: Observaciones (SIN TRIM - DIRECTA)
        celda = fila.appendChild(document.createElement('td'));
        celda.textContent = mov.observaciones || '-';
        celda.className = 'celda-centrada';
        
        // Celda 8: Acciones
        celda = fila.appendChild(document.createElement('td'));
        celda.className = 'celda-acciones';
        const btnEliminar = document.createElement('button');
        btnEliminar.className = 'btn-eliminar';
        btnEliminar.setAttribute('data-id', mov.id);
        btnEliminar.style.cssText = 'background-color: #f44336; color: white; padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; font-size: 13px;';
        btnEliminar.textContent = '🗑️ Eliminar';
        celda.appendChild(btnEliminar);
        
        movimientosTableBody.appendChild(fila);
    });
    
    recalcularTotales();
}

function recalcularTotales() {
    if (!totalCreditos || !totalPagos || !saldoPendiente) return;
    
    let sumCreditos = 0;
    let sumPagos = 0;
    
    if (clienteActual && clienteActual.movimientos) {
        clienteActual.movimientos.forEach(mov => {
            if (mov.tipo === 'CREDITO') {
                sumCreditos += mov.credito;
            } else if (mov.tipo === 'ABONO') {
                sumPagos += mov.pagos;
            }
        });
    }
    
    const saldo = sumCreditos - sumPagos;
    
    totalCreditos.textContent = formatearMoneda(sumCreditos);
    totalPagos.textContent = formatearMoneda(sumPagos);
    saldoPendiente.textContent = formatearMoneda(saldo);
}

// ===============================================================================
// ELIMINACIÓN DE MOVIMIENTOS
// ===============================================================================

function eliminarMovimiento(movimientoId) {
    console.log(`🗑️ [ELIMINAR] Eliminando movimiento ${movimientoId}`);
    
    if (!confirm('¿Está seguro de eliminar esta fila?')) {
        return;
    }
    
    const index = clienteActual.movimientos.findIndex(m => m.id === movimientoId);
    if (index === -1) {
        alert('❌ Movimiento no encontrado');
        return;
    }
    
    clienteActual.movimientos.splice(index, 1);
    guardarDatos();
    renderizarMovimientos();
    
    console.log(`✅ [ELIMINAR] Movimiento eliminado`);
}

// ===============================================================================
// PAGOS (ABONO)
// ===============================================================================

function procesarPago(movimientoId) {
    console.log(`💰 [PAGO] Procesando pago para ${movimientoId}`);
    
    const movimiento = clienteActual.movimientos.find(m => m.id === movimientoId);
    if (!movimiento || movimiento.tipo !== 'CREDITO') {
        alert('❌ Movimiento no válido');
        return;
    }
    
    const pagosTotales = clienteActual.movimientos
        .filter(m => m.tipo === 'ABONO' && m.creditoId === movimientoId)
        .reduce((sum, m) => sum + m.pagos, 0);
    const saldoActual = movimiento.credito - pagosTotales;
    
    const monto = prompt(
        `💳 REGISTRAR PAGO\n\nCrédito: ${formatearMoneda(movimiento.credito)}\nPagado: ${formatearMoneda(pagosTotales)}\nSaldo: ${formatearMoneda(saldoActual)}\n\nIngresa el monto:`,
        ''
    );
    
    if (monto === null) return;
    
    const montoPago = limpiarMonto(monto);
    
    if (montoPago <= 0) {
        alert('❌ Monto inválido');
        return;
    }
    
    if (montoPago > saldoActual) {
        alert(`❌ El monto no puede ser mayor a ${formatearMoneda(saldoActual)}`);
        return;
    }
    
    // Crear fila de ABONO
    const abono = {
        id: Date.now(),
        fecha: fechaHoy(),
        tipo: 'ABONO',
        producto: 'ABONO A CUENTA',
        cantidad: 0,
        precioUnitario: 0,
        credito: 0,
        pagos: montoPago,
        creditoId: movimientoId,
        observaciones: ''
    };
    
    // Insertar después del crédito
    const idx = clienteActual.movimientos.findIndex(m => m.id === movimientoId);
    clienteActual.movimientos.splice(idx + 1, 0, abono);
    
    guardarDatos();
    renderizarMovimientos();
    
    alert(`✅ Abono de ${formatearMoneda(montoPago)} registrado`);
}

// ===============================================================================
// DATALIST
// ===============================================================================

function actualizarClientesList() {
    console.log('📝 [DATALIST] Actualizando lista de clientes');
    // Nota: El dropdown se renderiza dinámicamente en el evento 'input' del clienteSearch
}

// ===============================================================================
// IMPORTAR EXCEL
// ===============================================================================

function procesarArchivoExcel(archivo) {
    console.log(`📂 [EXCEL] Procesando: ${archivo.name}`);
    
    const reader = new FileReader();
    
    reader.onload = function(e) {
        try {
            const datos = e.target.result;
            const workbook = XLSX.read(datos, { type: 'array' });
            
            const cantidadAntes = clientes.length;
            importarDelExcel(workbook);
            const cantidadDespues = clientes.length;
            const registrosNuevos = cantidadDespues - cantidadAntes;
            
            actualizarClientesList();
            
            if (registrosNuevos > 0) {
                alert(`✅ Éxito: Se cargaron ${registrosNuevos} cliente(s)`);
            } else {
                alert('✅ Éxito: Se procesó el archivo (posibles duplicados)');
            }
            
            console.log(`✅ [EXCEL] ${registrosNuevos} nuevos clientes`);
            
        } catch (error) {
            console.error('❌ Error Excel:', error);
            alert(`❌ Error al procesar el archivo: ${error.message}`);
        }
    };
    
    reader.onerror = () => {
        alert('❌ Error al leer el archivo');
    };
    
    reader.readAsArrayBuffer(archivo);
}

function importarDelExcel(workbook) {
    console.log('📊 [EXCEL] Importando datos...');
    
    workbook.SheetNames.forEach((nombreHoja) => {
        const ws = workbook.Sheets[nombreHoja];
        const filas = XLSX.utils.sheet_to_json(ws, { header: 1 });
        
        if (filas.length < 2) return;
        
        // Normalizar headers
        const headers = filas[0].map(h => String(h || '')
            .trim()
            .toLowerCase()
            .normalize('NFD')
            .replace(/\p{Diacritic}/gu, '')
            .replace(/[^a-z0-9]/g, ''));
        
        // Procesar filas
        filas.slice(1).forEach((fila) => {
            const obj = {};
            fila.forEach((celda, idx) => {
                obj[headers[idx]] = celda;
            });
            
            const nombreCliente = String(nombreHoja || '').trim();
            if (!nombreCliente) return;
            
            // Buscar o crear cliente
            let cliente = clientes.find(c => c.nombre.toLowerCase() === nombreCliente.toLowerCase());
            if (!cliente) {
                cliente = {
                    id: Date.now() + Math.random(),
                    nombre: nombreCliente,
                    movimientos: []
                };
                clientes.push(cliente);
            }
            
            const fecha = convertirFechaExcel(obj['fecha']);
            const producto = String(obj['producto'] || 'Sin especificar').trim();
            const cantidad = validarNumero(obj['cantidad'] || 1);
            const precioUnitario = limpiarMonto(obj['precio'] || obj['preciounit'] || 0);
            const credito = cantidad * precioUnitario;
            const observaciones = String(obj['observaciones'] || obj['notas'] || obj['nota'] || '').trim();
            
            if (fecha && producto && cantidad > 0 && precioUnitario > 0) {
                const movimiento = {
                    id: Date.now() + Math.random(),
                    fecha: fecha,
                    tipo: 'CREDITO',
                    producto: producto,
                    cantidad: cantidad,
                    precioUnitario: precioUnitario,
                    credito: credito,
                    pagos: 0,
                    observaciones: observaciones
                };
                
                cliente.movimientos.push(movimiento);
            }
        });
    });
    
    guardarDatos();
}

// ===============================================================================
// PERSISTENCIA
// ===============================================================================

function cargarDatos() {
    console.log('📥 [DATA] Cargando datos...');
    try {
        const datos = JSON.parse(localStorage.getItem('clientes_spa')) || [];
        clientes = datos;
        console.log(`✅ [DATA] ${clientes.length} clientes cargados`);
    } catch (error) {
        console.error('❌ Error cargando:', error);
        clientes = [];
    }
}

function guardarDatos() {
    console.log('💾 [DATA] Guardando datos...');
    try {
        localStorage.setItem('clientes_spa', JSON.stringify(clientes));
        console.log(`✅ [DATA] ${clientes.length} clientes guardados`);
    } catch (error) {
        console.error('❌ Error guardando:', error);
    }
}

console.log('✅ [INIT] Script listo\n');
