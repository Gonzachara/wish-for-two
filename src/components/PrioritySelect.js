import React from 'react';
import { AlertTriangle } from 'lucide-react';
import '../styles/PrioritySelect.css';

const PrioritySelect = ({ value, onChange }) => {
    const priorities = [
        { value: 'Baja', color: '#4CAF50' },
        { value: 'Media', color: '#FFC107' },
        { value: 'Alta', color: '#F44336' }
    ];

    return (
        <div className="input-wrapper priority-select-wrapper">
            <AlertTriangle size={18} className="input-icon" />
            <select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="input priority-select"
            >
                <option value="" disabled hidden>Prioridad</option>
                {priorities.map((priority) => (
                    <option 
                        key={priority.value} 
                        value={priority.value}
                        className="priority-option"
                    >
                        {priority.value}
                    </option>
                ))}
            </select>
            {value && (
                <span 
                    className="priority-circle"
                    style={{ backgroundColor: priorities.find(p => p.value === value)?.color }}
                ></span>
            )}
        </div>
    );
};

export default PrioritySelect;