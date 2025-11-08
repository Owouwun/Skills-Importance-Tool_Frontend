import React, { useState, useEffect } from 'react';
import { RefreshCcw, PlusCircle, Trash2, Edit2, Zap } from 'lucide-react';

// === CONSTANTS ===
// Ключ, под которым данные будут храниться в Local Storage браузера
const LOCAL_STORAGE_KEY = 'skill_tree_data'; 

/**
 * Utility function to find and add a new skill recursively.
 * @param {Array<Object>} nodes - The current array of nodes.
 * @param {string} parentName - The name of the node to attach the new skill to.
 * @param {string} newSkillName - The name of the new skill.
 * @returns {Array<Object>|null} The updated array of nodes, or null if the parent wasn't found.
 */
const findAndAddSkill = (nodes, parentName, newSkillName) => {
    for (let node of nodes) {
        if (node.name === parentName) {
            // Found the parent! Add the new skill
            node.descendants.push({
                name: newSkillName,
                descendants: []
            });
            // Return a copy of the root structure to ensure state update
            return [...nodes];
        }

        if (node.descendants && node.descendants.length > 0) {
            const updatedDescendants = findAndAddSkill(node.descendants, parentName, newSkillName);
            if (updatedDescendants) {
                // If a change was made deep in the tree, we need to return the updated structure up
                return [...nodes];
            }
        }
    }
    return null; // Parent not found in this subtree
};

// --- Initial Mock Data (used if Local Storage is empty) ---
const MOCK_DATA = [
    {
        name: "Бэкенд Разработка (Backend)",
        descendants: [
            {
                name: "Python / Django",
                descendants: [
                    { name: "Основы ORM", descendants: [] },
                    { name: "REST API", descendants: [] }
                ]
            },
            {
                name: "Node.js / Express",
                descendants: [
                    { name: "Аутентификация (JWT)", descendants: [] },
                    { name: "Базы данных (MongoDB)", descendants: [] }
                ]
            }
        ]
    },
    {
        name: "Фронтенд Разработка (Frontend)",
        descendants: [
            { name: "React / Хуки", descendants: [] },
            { name: "Tailwind CSS", descendants: [] }
        ]
    }
];

// === Skill Node Component ===
const SkillNode = React.memo(({ node, selectedNodeName, onNodeClick }) => {
    const isSelected = node.name === selectedNodeName;
    const hasChildren = node.descendants && node.descendants.length > 0;

    return (
        <li className="relative">
            {/* The Node Button/Content */}
            <div
                className={`
                    flex items-center p-2 my-1 cursor-pointer transition-all duration-200 rounded-lg group
                    text-gray-700 dark:text-gray-200
                    ${isSelected
                        ? 'bg-blue-600/90 text-white shadow-lg ring-4 ring-blue-300/50'
                        : 'hover:bg-gray-100 dark:hover:bg-gray-700/50 hover:shadow-md'
                    }
                `}
                onClick={() => onNodeClick(node.name)}
                title={`Нажмите, чтобы добавить навык к: ${node.name}`}
            >
                <Zap className={`w-4 h-4 mr-2 ${isSelected ? 'text-white' : 'text-yellow-500'}`} />
                <span className={`font-medium ${isSelected ? 'font-semibold' : ''}`}>
                    {node.name}
                </span>

                {/* Future Buttons (Edit/Delete) - currently disabled */}
                <div className="ml-auto flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                        className="p-1 rounded-full text-gray-400 hover:text-blue-500 disabled:opacity-30"
                        title="Редактировать (В разработке)"
                        disabled
                    >
                        <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                        className="p-1 rounded-full text-gray-400 hover:text-red-500 disabled:opacity-30"
                        title="Удалить (В разработке)"
                        disabled
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Render Descendants (Recursive Call) */}
            {hasChildren && (
                <ul className="ml-6 border-l-2 border-gray-200 dark:border-gray-700 pl-4">
                    {node.descendants.map((descendant) => (
                        <SkillNode
                            key={descendant.name}
                            node={descendant}
                            selectedNodeName={selectedNodeName}
                            onNodeClick={onNodeClick}
                        />
                    ))}
                </ul>
            )}
        </li>
    );
});


// === Main Application Component ===
const App = () => {
    // Убраны все состояния, связанные с Firebase (db, auth, userId)
    const [skills, setSkills] = useState([]);
    const [selectedNodeName, setSelectedNodeName] = useState(null);
    const [newSkillName, setNewSkillName] = useState('');
    const [statusMessage, setStatusMessage] = useState('Ожидание действий пользователя...');
    const [isLoading, setIsLoading] = useState(true);

    // 1. Загрузка данных из Local Storage
    useEffect(() => {
        try {
            const storedSkills = localStorage.getItem(LOCAL_STORAGE_KEY);
            if (storedSkills) {
                setSkills(JSON.parse(storedSkills));
                setStatusMessage(`Данные успешно загружены из хранилища.`);
            } else {
                // Инициализация данными по умолчанию, если Local Storage пуст
                setSkills(MOCK_DATA);
                localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(MOCK_DATA));
                setStatusMessage("Инициализация данных: создано дерево навыков по умолчанию в хранилище данных.");
            }
        } catch (error) {
            console.error("Ошибка загрузки данных из хранилища:", error);
            setSkills(MOCK_DATA);
            setStatusMessage("Ошибка загрузки данных из хранилища. Используются данные по умолчанию.");
        } finally {
            setIsLoading(false);
        }
    }, []); // Run only once on mount

    // Хелпер для сохранения данных в Local Storage
    const saveSkillsToLocalStorage = (data) => {
        try {
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error("Ошибка сохранения в хранилище данных:", error);
            setStatusMessage("Ошибка сохранения данных в хранилище.");
            return false;
        }
    }


    // 2. Обработчики
    const handleNodeClick = (name) => {
        setSelectedNodeName(name);
        setStatusMessage(`Выбран родительский навык: ${name}`);
    };

    const handleAddSkill = (e) => {
        e.preventDefault();

        if (!selectedNodeName) {
            setStatusMessage("Пожалуйста, выберите существующий навык (родителя), к которому нужно добавить новый.");
            return;
        }

        const skillNameTrimmed = newSkillName.trim();
        if (skillNameTrimmed === '') {
            setStatusMessage("Имя нового навыка не может быть пустым.");
            return;
        }

        // 1. Создание глубокой копии текущего состояния
        const updatedSkillsStructure = JSON.parse(JSON.stringify(skills));

        // 2. Нахождение и добавление нового навыка
        const newSkills = findAndAddSkill(updatedSkillsStructure, selectedNodeName, skillNameTrimmed);

        if (newSkills) {
            // 3. Сохранение в Local Storage и обновление состояния React
            if (saveSkillsToLocalStorage(newSkills)) {
                setSkills(newSkills); // Обновление состояния для мгновенного перерендера
                setNewSkillName('');
                setSelectedNodeName(null);
                setStatusMessage(`Навык "${skillNameTrimmed}" успешно добавлен к "${selectedNodeName}".`);
            }
        } else {
            setStatusMessage(`Ошибка: Родительский навык "${selectedNodeName}" не найден. Структура навыков не изменена.`);
        }
    };

    // --- Loading State ---
    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100">
                <div className="flex items-center space-x-2">
                    <RefreshCcw className="w-6 h-6 animate-spin text-blue-500" />
                    <span>Загрузка данных из хранилища...</span>
                </div>
            </div>
        );
    }

    // --- Main Render ---
    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 p-4 sm:p-8 font-sans">
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <header className="mb-8">
                    <h1 className="text-4xl font-extrabold text-gray-900 dark:text-white mb-2 flex items-center">
                        <Zap className="w-8 h-8 mr-3 text-blue-600" />
                        Дерево Навыков
                    </h1>
                    <p className="text-lg text-gray-600 dark:text-gray-400">
                        Кликните на навык, чтобы выбрать его в качестве родителя для добавления нового.
                    </p>
                </header>

                {/* Status and Info */}
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-lg mb-6 border-l-4 border-blue-500">
                    <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
                        Статус: <span className="text-gray-700 dark:text-gray-300">{statusMessage}</span>
                    </p>
                </div>

                {/* Main Layout: Tree and Form */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                    {/* --- 1. Tree Visualization --- */}
                    <div className="lg:col-span-2 bg-white dark:bg-gray-800 p-6 rounded-xl shadow-2xl h-full">
                        <h2 className="text-2xl font-semibold mb-4 border-b pb-2 border-gray-200 dark:border-gray-700">
                            Структура Навыков
                        </h2>
                        {skills.length > 0 ? (
                            <ul className="space-y-1">
                                {skills.map((node) => (
                                    <SkillNode
                                        key={node.name}
                                        node={node}
                                        selectedNodeName={selectedNodeName}
                                        onNodeClick={handleNodeClick}
                                    />
                                ))}
                            </ul>
                        ) : (
                            <p className="text-gray-500 dark:text-gray-400">Дерево навыков пусто. Проверьте хранилище данных.</p>
                        )}
                    </div>

                    {/* --- 2. Add Skill Form --- */}
                    <div className="lg:col-span-1 bg-white dark:bg-gray-800 p-6 rounded-xl shadow-2xl h-fit sticky top-4">
                        <h2 className="text-2xl font-semibold mb-4 border-b pb-2 border-gray-200 dark:border-gray-700">
                            Добавить Новый Навык
                        </h2>

                        <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg border border-blue-200 dark:border-blue-800">
                            <p className="text-sm font-medium text-blue-700 dark:text-blue-300">
                                Родительский навык:
                            </p>
                            <p className={`mt-1 text-lg font-bold truncate ${selectedNodeName ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-gray-500'}`}>
                                {selectedNodeName || 'НЕ ВЫБРАН'}
                            </p>
                        </div>

                        <form onSubmit={handleAddSkill} className="space-y-4">
                            <div>
                                <label htmlFor="newSkill" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Имя нового навыка:
                                </label>
                                <input
                                    id="newSkill"
                                    type="text"
                                    value={newSkillName}
                                    onChange={(e) => setNewSkillName(e.target.value)}
                                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-colors"
                                    placeholder="Например: Асинхронное программирование"
                                    required
                                    disabled={!selectedNodeName}
                                />
                            </div>

                            <button
                                type="submit"
                                className={`w-full flex items-center justify-center px-4 py-2 text-white font-semibold rounded-lg shadow-md transition-all duration-200
                                    ${selectedNodeName && newSkillName.trim() !== ''
                                        ? 'bg-blue-600 hover:bg-blue-700 focus:ring-4 focus:ring-blue-500/50'
                                        : 'bg-gray-400 cursor-not-allowed'
                                    }`}
                                disabled={!selectedNodeName || newSkillName.trim() === ''}
                            >
                                <PlusCircle className="w-5 h-5 mr-2" />
                                Добавить Навык
                            </button>
                        </form>
                        <p className="text-xs text-gray-500 dark:text-gray-500 mt-4 italic">
                            Новый навык появляется в дереве мгновенно (благодаря обновлению состояния React).
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default App;