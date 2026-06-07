import { useForm } from 'react-hook-form';
import { useState } from 'react';
import axios from 'axios';

const API_BASE = '/docentes';

function DocenteForm({ onCreated }) {
  const [serverError, setServerError] = useState('');
  const [serverSuccess, setServerSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isValid, isDirty },
  } = useForm({
    defaultValues: {
      nombre: '',
      correo: '',
      telefono: '',
      titulo: '',
      areaAcademica: '',
      dedicacion: '',
      aniosExperiencia: 0,
    },
    mode: 'onTouched',
  });

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    setServerError('');
    setServerSuccess('');

    try {
      const payload = {
        ...data,
        aniosExperiencia: Number(data.aniosExperiencia),
      };

      const res = await axios.post(API_BASE, payload);
      setServerSuccess(`Docente creado correctamente (ID: ${res.data.id})`);
      reset();
      if (onCreated) onCreated(res.data);
    } catch (err) {
      const msg = err?.response?.data?.error || 'Error al conectar con el servidor';
      setServerError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto mt-10 px-4">
      <div className="bg-white/60 dark:bg-gray-900/40 backdrop-blur-xl border border-gray-200 dark:border-gray-800 rounded-3xl shadow-2xl shadow-gray-300/40 dark:shadow-black/40 overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 px-8 py-6">
          <h2 className="text-2xl font-bold text-white tracking-tight">Registrar Docente</h2>
          <p className="text-indigo-100 text-sm mt-1">Complete los campos para crear un nuevo docente</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-8 space-y-6">
          {serverError && (
            <div className="rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {serverError}
            </div>
          )}
          {serverSuccess && (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
              {serverSuccess}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <label htmlFor="nombre" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">Nombre completo</label>
              <input
                id="nombre"
                type="text"
                {...register('nombre', { required: 'El nombre es requerido', minLength: { value: 3, message: 'Mínimo 3 caracteres' } })}
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white/70 dark:bg-gray-800/70 px-4 py-2.5 text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                placeholder="Ej: María González"
              />
              {errors.nombre && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.nombre.message}</p>}
            </div>

            <div className="md:col-span-2">
              <label htmlFor="correo" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">Correo institucional</label>
              <input
                id="correo"
                type="email"
                {...register('correo', { required: 'El correo es requerido', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Correo inválido' } })}
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white/70 dark:bg-gray-800/70 px-4 py-2.5 text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                placeholder="correo@uni.edu"
              />
              {errors.correo && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.correo.message}</p>}
            </div>

            <div>
              <label htmlFor="telefono" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">Teléfono</label>
              <input
                id="telefono"
                type="tel"
                {...register('telefono', { required: 'El teléfono es requerido', pattern: { value: /^[0-9+\-() ]{7,20}$/, message: 'Teléfono inválido' } })}
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white/70 dark:bg-gray-800/70 px-4 py-2.5 text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                placeholder="3001234567"
              />
              {errors.telefono && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.telefono.message}</p>}
            </div>

            <div>
              <label htmlFor="titulo" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">Título académico</label>
              <input
                id="titulo"
                type="text"
                {...register('titulo', { required: 'El título es requerido' })}
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white/70 dark:bg-gray-800/70 px-4 py-2.5 text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                placeholder="Licenciatura en Matemáticas"
              />
              {errors.titulo && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.titulo.message}</p>}
            </div>

            <div>
              <label htmlFor="areaAcademica" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">Área</label>
              <input
                id="areaAcademica"
                type="text"
                {...register('areaAcademica', { required: 'El área es requerida' })}
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white/70 dark:bg-gray-800/70 px-4 py-2.5 text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                placeholder="Ciencias Básicas"
              />
              {errors.areaAcademica && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.areaAcademica.message}</p>}
            </div>

            <div>
              <label htmlFor="dedicacion" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">Dedicación</label>
              <select
                id="dedicacion"
                {...register('dedicacion', { required: 'La dedicación es requerida' })}
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white/70 dark:bg-gray-800/70 px-4 py-2.5 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
              >
                <option value="" disabled>Selecciona...</option>
                <option value="Tiempo completo">Tiempo completo</option>
                <option value="Medio tiempo">Medio tiempo</option>
                <option value="Cátedra">Cátedra</option>
              </select>
              {errors.dedicacion && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.dedicacion.message}</p>}
            </div>

            <div>
              <label htmlFor="aniosExperiencia" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">Años de experiencia</label>
              <input
                id="aniosExperiencia"
                type="number"
                min="0"
                {...register('aniosExperiencia', { required: 'Requerido', min: { value: 0, message: 'No puede ser negativo' }, valueAsNumber: true })}
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white/70 dark:bg-gray-800/70 px-4 py-2.5 text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                placeholder="0"
              />
              {errors.aniosExperiencia && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{errors.aniosExperiencia.message}</p>}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={!isValid || isSubmitting}
              className="w-full md:w-auto px-8 py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 text-white font-semibold text-sm tracking-wide shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/50 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 transition-all"
            >
              {isSubmitting ? 'Guardando...' : 'Guardar Docente'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default DocenteForm;
