import { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = '/docentes';

function DocenteList() {
  const [docentes, setDocentes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDocentes = async () => {
      try {
        const res = await axios.get(API_BASE);
        setDocentes(res.data);
      } catch (err) {
        setError('No se pudo cargar la lista de docentes. Verifica que el backend esté corriendo en el puerto 3001.');
      } finally {
        setLoading(false);
      }
    };
    fetchDocentes();
  }, []);

  if (loading) {
    return (
      <div className="w-full max-w-5xl mx-auto mt-16 px-4 text-center text-gray-500 dark:text-gray-400">
        <div className="inline-flex items-center gap-2 bg-white/60 dark:bg-gray-900/40 border border-gray-200 dark:border-gray-800 rounded-2xl px-6 py-4 shadow-lg">
          <div className="h-6 w-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-medium">Conectando con el backend...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full max-w-5xl mx-auto mt-16 px-4">
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-2xl px-6 py-5 text-sm text-red-700 dark:text-red-300 text-center">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-5xl mx-auto mt-16 px-4">
      <div className="bg-white/60 dark:bg-gray-900/40 backdrop-blur-xl border border-gray-200 dark:border-gray-800 rounded-3xl shadow-2xl shadow-gray-300/40 dark:shadow-black/40 overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 px-8 py-6">
          <h2 className="text-2xl font-bold text-white tracking-tight">Lista de Docentes</h2>
          <p className="text-indigo-100 text-sm mt-1">Total: {docentes.length} docente(s)</p>
        </div>

        {docentes.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-500">No hay docentes registrados.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="bg-gray-100/70 dark:bg-gray-800/60">
                  <th className="px-6 py-3 font-semibold text-gray-600 dark:text-gray-300">ID</th>
                  <th className="px-6 py-3 font-semibold text-gray-600 dark:text-gray-300">Nombre</th>
                  <th className="px-6 py-3 font-semibold text-gray-600 dark:text-gray-300">Correo</th>
                  <th className="px-6 py-3 font-semibold text-gray-600 dark:text-gray-300">Título</th>
                  <th className="px-6 py-3 font-semibold text-gray-600 dark:text-gray-300">Área</th>
                  <th className="px-6 py-3 font-semibold text-gray-600 dark:text-gray-300">Dedicación</th>
                  <th className="px-6 py-3 font-semibold text-gray-600 dark:text-gray-300">Experiencia</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {docentes.map((d) => (
                  <tr key={d.id} className="bg-white/40 dark:bg-gray-900/20 hover:bg-white/80 dark:hover:bg-gray-900/40 transition-colors">
                    <td className="px-6 py-4 text-gray-700 dark:text-gray-300">{d.id}</td>
                    <td className="px-6 py-4 text-gray-900 dark:text-gray-100 font-medium">{d.nombre}</td>
                    <td className="px-6 py-4 text-gray-700 dark:text-gray-300">{d.correo}</td>
                    <td className="px-6 py-4 text-gray-700 dark:text-gray-300">{d.titulo}</td>
                    <td className="px-6 py-4 text-gray-700 dark:text-gray-300">{d.areaAcademica}</td>
                    <td className="px-6 py-4 text-gray-700 dark:text-gray-300">{d.dedicacion}</td>
                    <td className="px-6 py-4 text-gray-700 dark:text-gray-300">{d.aniosExperiencia}</td>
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
