import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import axios from 'axios';
import Swal from 'sweetalert2';

const API_BASE = '/docentes';

function DocenteForm({ docente, onSaved }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEditing = Boolean(docente);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isValid },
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

  useEffect(() => {
    if (docente) {
      reset({
        nombre: docente.nombre || '',
        correo: docente.correo || '',
        telefono: docente.telefono || '',
        titulo: docente.titulo || '',
        areaAcademica: docente.areaAcademica || '',
        dedicacion: docente.dedicacion || '',
        aniosExperiencia: docente.aniosExperiencia ?? 0,
      });
    } else {
      reset({
        nombre: '',
        correo: '',
        telefono: '',
        titulo: '',
        areaAcademica: '',
        dedicacion: '',
        aniosExperiencia: 0,
      });
    }
  }, [docente, reset]);

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    try {
      const payload = { ...data, aniosExperiencia: Number(data.aniosExperiencia) };

      if (isEditing) {
        const res = await axios.put(`${API_BASE}/${docente.id}`, payload);
        await Swal.fire({
          icon: 'success',
          title: 'Docente actualizado',
          text: `"${res.data.nombre}" se actualizó correctamente.`,
          timer: 2200,
          showConfirmButton: false,
          timerProgressBar: true,
        });
        if (onSaved) onSaved('updated', res.data);
      } else {
        const res = await axios.post(API_BASE, payload);
        await Swal.fire({
          icon: 'success',
          title: 'Registro exitoso',
          text: `"${res.data.nombre}" se creó correctamente (ID: ${res.data.id}).`,
          timer: 2200,
          showConfirmButton: false,
          timerProgressBar: true,
        });
        if (onSaved) onSaved('created', res.data);
      }
    } catch (err) {
      const msg = err?.response?.data?.error || 'Error al conectar con el servidor';
      Swal.fire({
        icon: 'error',
        title: 'Operación fallida',
        text: msg,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full">
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-xl shadow-gray-300/40 dark:shadow-black/40 overflow-hidden">
        <div className="bg-gradient-to-r from-slate-800 to-slate-700 px-8 py-5">
          <h2 className="text-xl font-bold text-white tracking-tight">{isEditing ? 'Editar Docente' : 'Registrar Docente'}</h2>
          <p className="text-slate-300 text-xs mt-1">{isEditing ? 'Modifique la información del docente' : 'Complete los campos del formulario'}</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label htmlFor="nombre" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wide">Nombre completo</label>
              <input
                id="nombre"
                type="text"
                {...register('nombre', { required: 'El nombre es requerido', minLength: { value: 3, message: 'Mínimo 3 caracteres' } })}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all"
                placeholder="Ej: María González"
              />
              {errors.nombre && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.nombre.message}</p>}
            </div>

            <div className="md:col-span-2">
              <label htmlFor="correo" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wide">Correo institucional</label>
              <input
                id="correo"
                type="email"
                {...register('correo', { required: 'El correo es requerido', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Correo inválido' } })}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all"
                placeholder="correo@universidad.edu"
              />
              {errors.correo && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.correo.message}</p>}
            </div>

            <div>
              <label htmlFor="telefono" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wide">Teléfono</label>
              <input
                id="telefono"
                type="tel"
                {...register('telefono', { required: 'El teléfono es requerido', pattern: { value: /^[0-9+\-() ]{7,20}$/, message: 'Teléfono inválido' } })}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all"
                placeholder="3001234567"
              />
              {errors.telefono && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.telefono.message}</p>}
            </div>

            <div>
              <label htmlFor="titulo" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wide">Título académico</label>
              <input
                id="titulo"
                type="text"
                {...register('titulo', { required: 'El título es requerido' })}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all"
                placeholder="Licenciatura en Matemáticas"
              />
              {errors.titulo && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.titulo.message}</p>}
            </div>

            <div>
              <label htmlFor="areaAcademica" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wide">Área</label>
              <input
                id="areaAcademica"
                type="text"
                {...register('areaAcademica', { required: 'El área es requerida' })}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all"
                placeholder="Ciencias Básicas"
              />
              {errors.areaAcademica && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.areaAcademica.message}</p>}
            </div>

            <div>
              <label htmlFor="dedicacion" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wide">Dedicación</label>
              <select
                id="dedicacion"
                {...register('dedicacion', { required: 'La dedicación es requerida' })}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all"
              >
                <option value="" disabled>Selecciona...</option>
                <option value="Tiempo completo">Tiempo completo</option>
                <option value="Medio tiempo">Medio tiempo</option>
                <option value="Cátedra">Cátedra</option>
              </select>
              {errors.dedicacion && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.dedicacion.message}</p>}
            </div>

            <div>
              <label htmlFor="aniosExperiencia" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wide">Años de experiencia</label>
              <input
                id="aniosExperiencia"
                type="number"
                min="0"
                {...register('aniosExperiencia', { required: 'Requerido', min: { value: 0, message: 'No puede ser negativo' }, valueAsNumber: true })}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all"
                placeholder="0"
              />
              {errors.aniosExperiencia && <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.aniosExperiencia.message}</p>}
            </div>
          </div>

          <div className="pt-1 flex items-center gap-3">
            <button
              type="submit"
              disabled={!isValid || isSubmitting}
              className="px-6 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? 'Guardando...' : isEditing ? 'Actualizar' : 'Guardar'}
            </button>

            {isEditing && (
              <button
                type="button"
                onClick={() => onSaved && onSaved('cancel', null)}
                className="px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

export default DocenteForm;
