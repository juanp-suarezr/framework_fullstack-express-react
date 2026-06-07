import DocenteForm from './DocenteForm.jsx';
import DocenteList from './DocenteList.jsx';

function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-indigo-50 to-purple-100 dark:from-gray-950 dark:via-gray-900 dark:to-gray-900 py-10">
      <div className="max-w-7xl mx-auto px-4 space-y-8">
        <header className="text-center space-y-2">
          <h1 className="text-4xl md:text-5xl font-extrabold bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 bg-clip-text text-transparent">
            Sistema de Gestión de Docentes
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Frontend + Backend conectados · API Express + MySQL
          </p>
        </header>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-10 items-start">
          <DocenteForm />
          <DocenteList />
        </div>
      </div>
    </div>
  );
}

export default App;
