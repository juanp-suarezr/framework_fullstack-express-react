import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';

const API_BASE = '/docentes';

function DocenteList({ refreshKey, onEdit }) {
  const [docentes, setDocentes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDocentes = useCallback(async () => {
    try {
      const res = await axios.get(API_BASE);
      setDocentes(res.data);
    } catch (err) {
      setError('No se pudo cargar la información. Verifica la conexión con el servidor.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocentes();
  }, [fetchDocentes, refreshKey]);

  const handleDelete = async (id, nombre) => {
    const confirm = await Swal.fire({
      icon: 'warning',
      title: '¿Eliminar registro?',
      text: `Se eliminará a "${nombre}" de forma permanente.`,
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
    });

    if (!confirm.isConfirmed) return;

    try {
      await axios.delete(`${API_BASE}/${id}`);
      setDocentes((prev) => prev.filter((d) => d.id !== id));
      await Swal.fire({
        icon: 'success',
        title: 'Eliminado',
        text: 'El registro se eliminó correctamente.',
        timer: 1800,
        showConfirmButton: false,
        timerProgressBar: true,
      });
    } catch {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No se pudo eliminar el registro.',
      });
    }
  };

  if (loading) {
    return (
      <div className="w-full mx-auto px-4 text-center text-gray-500 dark:text-gray-400">
        <div className="inline-flex items-center gap-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-6 py-4 shadow-lg">
          <div className="h-5 w-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-medium">Cargando información...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full mx-auto px-4">
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl px-5 py-4 text-xs text-red-700 dark:text-red-300 text-center">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full mx-auto px-4">
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-xl shadow-gray-300/40 dark:shadow-black/40 overflow-hidden">
        <div className="bg-gradient-to-r from-slate-800 to-slate-700 px-6 py-5 flex items-end justify-between">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">Registros</h2>
            <p className="text-slate-400 text-xs mt-1">Total: {docentes.length} registro(s)</p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white/10 text-white text-xs font-semibold">Listado</span>
        </div>

        {docentes.length === 0 ? (
          <div className="p-8 text-center text-xs text-gray-500 dark:text-gray-400">No hay registros disponibles.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead>
                <tr className="bg-gray-100/80 dark:bg-gray-800/70">
                  <th className="px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">ID</th>
                  <th className="px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Nombre</th>
                  <th className="px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Correo</th>
                  <th className="px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Título</th>
                  <th className="px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Área</th>
                  <th className="px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Dedicación</th>
                  <th className="px-4 py-3 font-semibold text-gray-600 dark:text-gray-400">Experiencia</th>
                  <th className="px-4 py-3 font-semibold text-gray-600 dark:text-gray-400 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {docentes.map((d) => (
                  <tr key={d.id} className="bg-white/40 dark:bg-gray-900/20 hover:bg-white/80 dark:hover:bg-gray-900/40 transition-colors">
                    <td className="px-4 py-3.5 text-gray-700 dark:text-gray-400 font-mono">{d.id}</td>
                    <td className="px-4 py-3.5 text-gray-900 dark:text-gray-100 font-medium">{d.nombre}</td>
                    <td className="px-4 py-3.5 text-gray-700 dark:text-gray-400">{d.correo}</td>
                    <td className="px-4 py-3.5 text-gray-700 dark:text-gray-400">{d.titulo}</td>
                    <td className="px-4 py-3.5 text-gray-700 dark:text-gray-400">{d.areaAcademica}</td>
                    <td className="px-4 py-3.5 text-gray-700 dark:text-gray-400">{d.dedicacion}</td>
                    <td className="px-4 py-3.5 text-gray-700 dark:text-gray-400">{d.aniosExperiencia}</td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEdit && onEdit(d)}
                          className="px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium shadow-sm transition-colors"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(d.id, d.nombre)}
                          className="px-2.5 py-1.5 rounded-md border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-medium transition-colors"
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default DocenteList;
