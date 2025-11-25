import React, { useState, useEffect } from 'react';
import { RefreshCcw, PlusCircle, Trash2, Edit2, Zap, AlertTriangle } from 'lucide-react';

// === API Configuration ===
const API_BASE_URL = 'http://localhost:8080/api/skills';

/**
 * 1. Функция для получения дерева навыков
 */
const fetchSkills = async () => {
    try {
        const response = await fetch(API_BASE_URL, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
            throw new Error(`Ошибка HTTP: ${response.status}`);
        }
        
        const data = await response.json();

        let rootNode = null;
        
        if (Array.isArray(data) && data.length > 0) {
            // ФОРМАТ A: Ответ - массив, берем первый элемент (корень)
            rootNode = data[0];
        } else if (
            (data && typeof data.name === 'string' && Array.isArray(data.children))
            || (data && data.children == null)) {
            // ФОРМАТ B: Ответ - объект, который сам является корневым узлом
            rootNode = data;
        }

        return rootNode;

    } catch (error) {
        console.error("Ошибка получения данных:", error);
        throw new Error(`Не удалось загрузить данные с бэкенда: ${error.message}`);
    }
};

/**
 * 2. Функция для отправки нового навыка на бэкенд
 */
const addSkill = async (newSkillData) => {
    try {
        const response = await fetch(API_BASE_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newSkillData),
        });

        if (!response.ok) {
            // Если бэкенд возвращает статус 4xx или 5xx
            const errorText = await response.text();
            throw new Error(`Ошибка POST запроса: ${response.status} - ${errorText}`);
        }

        // POST запрос успешный (ожидаем 200/201/204)
        return true; 

    } catch (error) {
        console.error("Ошибка сохранения навыка:", error);
        throw new Error(`Не удалось сохранить навык: ${error.message}`);
    }
};

/**
 * 3. Функция для удаления навыка
 */
const deleteSkill = async (skillData) => {
    try {
        const response = await fetch(API_BASE_URL, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(skillData),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Ошибка DELETE запроса: ${response.status} - ${errorText}`);
        }

        return true;

    } catch (error) {
        console.error("Ошибка удаления навыка:", error);
        throw new Error(`Не удалось удалить навык: ${error.message}`);
    }
};


// === Skill Node Component ===

// Утилита для рекурсивного поиска пути до узла.
// Используется для формирования Path в POST запросе.
const findNodePath = (currentNode, targetName, currentPath = []) => {
    if (currentNode.name === targetName) {
        // Мы нашли родителя, возвращаем путь до него
        return currentPath;
    }
    
    if (currentNode.children && currentNode.children.length > 0) {
        for (const child of currentNode.children) {
            const path = findNodePath(child, targetName, [...currentPath, currentNode.name]);
            if (path) {
                return path;
            }
        }
    }
    return null;
};


const SkillNode = React.memo(({ 
    node, 
    selectedNodeName, 
    onNodeClick, 
    onDeleteClick,  // Функция удаления
    parentPath = [] // Путь к родительскому узлу (для root'а - пустой массив)
}) => {
    
    const isSelected = node.name === selectedNodeName;
    const hasChildren = node.children && node.children.length > 0;
    // Корневой узел - это узел, у которого нет родителя
    const isRoot = parentPath.length === 0;

    const handleDelete = (e) => {
        // Останавливаем "всплытие" события, чтобы не сработал onNodeClick
        e.stopPropagation(); 
        if (!isRoot && !hasChildren) {
            onDeleteClick(node.name, parentPath);
        }
    };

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
                title={`Нажмите, чтобы выбрать родителя: ${node.name}`}
            >
                <Zap className={`w-4 h-4 mr-2 ${isSelected ? 'text-white' : 'text-yellow-500'}`} />
                <span className={`font-medium ${isSelected ? 'font-semibold' : ''}`}>
                    {node.name}
                </span>

                {/* (Edit/Delete) */}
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
                        title={
                            isRoot ? "Нельзя удалить корень" :
                            hasChildren ? "Нельзя удалить узел с дочерними элементами" :
                            "Удалить навык"
                        }
                        disabled={isRoot || hasChildren}
                        onClick={handleDelete}
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Render Children (Recursive Call) */}
            {hasChildren && (
                <ul className="ml-6 border-l-2 border-gray-200 dark:border-gray-700 pl-4">
                    {node.children.map((child) => {
                        // Рассчитываем путь для дочернего элемента:
                        // это путь его родителя + имя его родителя
                        const childsParentPath = [...parentPath, node.name];
                        
                        return (
                            <SkillNode
                                key={`${child.name}-${node.name}`} 
                                node={child}
                                selectedNodeName={selectedNodeName}
                                onNodeClick={onNodeClick}
                                onDeleteClick={onDeleteClick} // Передаем функцию удаления дальше
                                parentPath={childsParentPath} // Передаем рассчитанный путь
                            />
                        );
                    })}
                </ul>
            )}
        </li>
    );
});


// === Main Application Component (API Version) ===
const SkillImportanceTool = () => {
    // RootNode - поскольку бэкенд гарантирует одно дерево, храним только корень
    const [rootNode, setRootNode] = useState(null); 
    const [selectedNodeName, setSelectedNodeName] = useState(null);
    const [newSkillName, setNewSkillName] = useState('');
    const [statusMessage, setStatusMessage] = useState('Загрузка данных...');
    const [isLoading, setIsLoading] = useState(true);

    // --- Data Fetching Logic (GET /api/skills) ---
    const loadSkills = async () => {
        setIsLoading(true);
        setStatusMessage('Загрузка данных с бэкенда...');
        try {
            const data = await fetchSkills();
            if (data) {
                setRootNode(data);
                setStatusMessage(`Дерево навыков успешно загружено. Корень: ${data.name}`);
            } else {
                setRootNode(null);
                setStatusMessage('Бэкенд вернул пустое дерево.');
            }
        } catch (error) {
            setStatusMessage(`Ошибка загрузки: ${error.message}`);
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    // Загрузка данных при монтировании
    useEffect(() => {
        loadSkills();
    }, []); 

    // --- Handlers ---
    const handleNodeClick = (name) => {
        setSelectedNodeName(name);
        setStatusMessage(`Выбран родительский навык: ${name}`);
    };

    const handleAddSkill = async (e) => {
        e.preventDefault();

        if (!selectedNodeName) {
            setStatusMessage("Пожалуйста, выберите существующий навык (родителя).");
            return;
        }

        const skillNameTrimmed = newSkillName.trim();
        if (skillNameTrimmed === '') {
            setStatusMessage("Имя нового навыка не может быть пустым.");
            return;
        }

        // 1. Формирование Path: Находим массив предков выбранного родителя.
        // Мы знаем, что rootNode не null, так как дерево загружено.
        const pathArray = findNodePath(rootNode, selectedNodeName, []);
        
        if (pathArray === null) {
            setStatusMessage(`Критическая ошибка: Не удалось найти путь до родителя "${selectedNodeName}".`);
            console.error("findNodePath вернул null для:", selectedNodeName, rootNode);
            return;
        }
        
        // pathArray - это массив предков, исключая родителя. 
        // По ТЗ: Path - это массив имен навыков-предков, начиная с корня и заканчивая родителем.
        // В нашем случае, findNodePath возвращает предков узла selectedNodeName, 
        // поэтому нам нужно добавить сам selectedNodeName в конец пути.
        const fullPath = [...pathArray, selectedNodeName];


        const newSkillData = {
            name: skillNameTrimmed,
            path: fullPath
        };
        
        setStatusMessage(`Отправка навыка "${skillNameTrimmed}" на бэкенд...`);

        // 2. Отправка на бэкенд (POST /api/skills)
        try {
            await addSkill(newSkillData);
            setNewSkillName('');
            setSelectedNodeName(null);
            
            // 3. МГНОВЕННОЕ ОБНОВЛЕНИЕ: 
            // Поскольку бэкенд обновил базу, мы немедленно запрашиваем обновленное дерево.
            await loadSkills(); 
            setStatusMessage(`Навык "${skillNameTrimmed}" успешно добавлен и загружено новое дерево.`);
            
        } catch (error) {
            setStatusMessage(`Ошибка при добавлении: ${error.message}`);
        }
    };

    const handleDeleteSkill = async (name, parentPath) => {
        const skillData = {
            name: name,
            path: parentPath
        };

        setStatusMessage(`Удаление навыка "${name}"...`);

        try {
            await deleteSkill(skillData);

            if (selectedNodeName === name) {
                setSelectedNodeName(null);
            }

            await loadSkills();
            setStatusMessage(`Навык "${name}" успешно удален. Дерево обновлено.`);

        } catch (error) {
            setStatusMessage(`Ошибка при удалении: ${error.message}`);
        }
    };


    // --- Render ---
    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100">
                <div className="flex items-center space-x-2">
                    <RefreshCcw className="w-6 h-6 animate-spin text-blue-500" />
                    <span>{statusMessage}</span>
                </div>
            </div>
        );
    }
    
    // Если данные загружены, но rootNode пуст
    if (!rootNode) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 p-8">
                <AlertTriangle className="w-12 h-12 text-red-500 mb-4" />
                <h2 className="text-2xl font-bold">Не удалось загрузить корневое дерево навыков.</h2>
                <p className="text-gray-500 mt-2">Проверьте доступность и ответ от {API_BASE_URL}.</p>
                <button 
                    onClick={loadSkills} 
                    className="mt-6 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                    Повторить Загрузку
                </button>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 p-4 sm:p-8 font-sans">
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <header className="mb-8">
                    <h1 className="text-4xl font-extrabold text-gray-900 dark:text-white mb-2 flex items-center">
                        <Zap className="w-8 h-8 mr-3 text-blue-600" />
                        Дерево Навыков (API)
                    </h1>
                </header>

                {/* Status */}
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
                            Структура Навыков: {rootNode.name}
                        </h2>
                        {/* Рендерим только корневой элемент */}
                        <ul className="space-y-1">
                            <SkillNode
                                key={rootNode.name}
                                node={rootNode}
                                selectedNodeName={selectedNodeName}
                                onNodeClick={handleNodeClick}
                                onDeleteClick={handleDeleteSkill}
                            />
                        </ul>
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
                            После добавления или удаления фронтенд немедленно запросит обновленное дерево у бэкенда.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SkillImportanceTool;