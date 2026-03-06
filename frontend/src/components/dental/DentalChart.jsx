import { useState } from 'react'
import { TOOTH_CONDITIONS } from '../../lib/constants'

const UPPER_RIGHT = [18, 17, 16, 15, 14, 13, 12, 11]
const UPPER_LEFT = [21, 22, 23, 24, 25, 26, 27, 28]
const LOWER_LEFT = [31, 32, 33, 34, 35, 36, 37, 38]
const LOWER_RIGHT = [48, 47, 46, 45, 44, 43, 42, 41]

function ToothShape({ x, y, number, condition, onClick, editable, isUpper }) {
  const cond = TOOTH_CONDITIONS[condition] || TOOTH_CONDITIONS.H
  const isMolar = [16, 17, 18, 26, 27, 28, 36, 37, 38, 46, 47, 48].includes(number)
  const isPremolar = [14, 15, 24, 25, 34, 35, 44, 45].includes(number)
  const width = isMolar ? 38 : isPremolar ? 32 : 28
  const height = 44

  return (
    <g
      transform={`translate(${x}, ${y})`}
      onClick={() => editable && onClick?.(number)}
      className={editable ? 'cursor-pointer' : ''}
    >
      {/* Tooth body */}
      <rect
        x={-width / 2}
        y={isUpper ? 0 : -height}
        width={width}
        height={height}
        rx={isMolar ? 6 : isPremolar ? 5 : 4}
        fill={condition === 'M' ? '#f1f5f9' : cond.color + '22'}
        stroke={cond.color}
        strokeWidth={2}
        strokeDasharray={condition === 'M' ? '4,3' : 'none'}
      />
      {/* Root lines */}
      {condition !== 'M' && (
        <>
          <line
            x1={0} y1={isUpper ? height : -height}
            x2={0} y2={isUpper ? height + 14 : -height - 14}
            stroke={cond.color}
            strokeWidth={1.5}
            opacity={0.5}
          />
          {isMolar && (
            <>
              <line
                x1={-8} y1={isUpper ? height : -height}
                x2={-10} y2={isUpper ? height + 12 : -height - 12}
                stroke={cond.color}
                strokeWidth={1.5}
                opacity={0.5}
              />
              <line
                x1={8} y1={isUpper ? height : -height}
                x2={10} y2={isUpper ? height + 12 : -height - 12}
                stroke={cond.color}
                strokeWidth={1.5}
                opacity={0.5}
              />
            </>
          )}
        </>
      )}
      {/* Condition indicator dot */}
      {condition !== 'H' && condition !== 'M' && (
        <circle
          cx={0}
          cy={isUpper ? height / 2 : -height / 2}
          r={6}
          fill={cond.color}
        />
      )}
      {/* Tooth number */}
      <text
        x={0}
        y={isUpper ? -8 : 16}
        textAnchor="middle"
        fontSize={10}
        fontWeight={600}
        fill="#475569"
      >
        {number}
      </text>
      {/* Condition code */}
      {condition !== 'H' && (
        <text
          x={0}
          y={isUpper ? height + 28 : -height - 18}
          textAnchor="middle"
          fontSize={8}
          fontWeight={700}
          fill={cond.color}
        >
          {condition}
        </text>
      )}
    </g>
  )
}

export default function DentalChart({ chartData = {}, onToothClick, editable = false }) {
  const [selectedTooth, setSelectedTooth] = useState(null)
  const [showConditionPicker, setShowConditionPicker] = useState(false)

  const handleToothClick = (number) => {
    if (!editable) return
    setSelectedTooth(number)
    setShowConditionPicker(true)
  }

  const handleConditionSelect = (condition) => {
    if (selectedTooth) {
      onToothClick?.(selectedTooth, condition)
      setShowConditionPicker(false)
      setSelectedTooth(null)
    }
  }

  const renderRow = (teeth, startX, y, isUpper) => {
    let currentX = startX
    return teeth.map((num, i) => {
      const isMolar = [16, 17, 18, 26, 27, 28, 36, 37, 38, 46, 47, 48].includes(num)
      const isPremolar = [14, 15, 24, 25, 34, 35, 44, 45].includes(num)
      const spacing = isMolar ? 42 : isPremolar ? 36 : 32
      currentX += spacing
      return (
        <ToothShape
          key={num}
          x={currentX}
          y={y}
          number={num}
          condition={chartData[num] || 'H'}
          onClick={handleToothClick}
          editable={editable}
          isUpper={isUpper}
        />
      )
    })
  }

  return (
    <div className="space-y-4">
      <svg viewBox="0 0 680 300" className="w-full max-w-3xl mx-auto">
        {/* Center line */}
        <line x1={340} y1={20} x2={340} y2={280} stroke="#e2e8f0" strokeWidth={1} strokeDasharray="4,4" />
        <text x={340} y={155} textAnchor="middle" fontSize={10} fill="#94a3b8">R | L</text>

        {/* Labels */}
        <text x={20} y={80} fontSize={11} fontWeight={600} fill="#64748b">Upper Right</text>
        <text x={580} y={80} fontSize={11} fontWeight={600} fill="#64748b">Upper Left</text>
        <text x={20} y={230} fontSize={11} fontWeight={600} fill="#64748b">Lower Right</text>
        <text x={580} y={230} fontSize={11} fontWeight={600} fill="#64748b">Lower Left</text>

        {/* Upper teeth */}
        {renderRow(UPPER_RIGHT, 30, 50, true)}
        {renderRow(UPPER_LEFT, 340, 50, true)}

        {/* Lower teeth */}
        {renderRow(LOWER_LEFT, 30, 250, false)}
        {renderRow(LOWER_RIGHT, 340, 250, false)}
      </svg>

      {/* Condition picker popup */}
      {showConditionPicker && (
        <div className="card p-4 animate-fade-in">
          <h4 className="text-sm font-semibold mb-3">
            Select condition for Tooth #{selectedTooth}
          </h4>
          <div className="flex flex-wrap gap-2">
            {Object.entries(TOOTH_CONDITIONS).map(([code, { label, color }]) => (
              <button
                key={code}
                onClick={() => handleConditionSelect(code)}
                className="btn btn-sm border-2 hover:shadow-md transition-all"
                style={{ borderColor: color, color: color, backgroundColor: color + '11' }}
              >
                {code} - {label}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowConditionPicker(false)}
            className="btn btn-ghost btn-sm mt-2"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-3 justify-center">
        {Object.entries(TOOTH_CONDITIONS).map(([code, { label, color }]) => (
          <div key={code} className="flex items-center gap-1.5 text-xs">
            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
            <span className="text-text-secondary">{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
