import { useState, useRef } from 'react'
import { Mic, MicOff, Loader2, Send } from 'lucide-react'

export default function VoiceRecorder({ onTranscript, onSend }) {
  const [isRecording, setIsRecording] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [transcript, setTranscript] = useState('')
  const mediaRecorderRef = useRef(null)
  const chunksRef = useRef([])

  const startRecording = async () => {
    try {
      // Try Web Speech API first (free, built-in)
      if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
        const recognition = new SpeechRecognition()
        recognition.continuous = false
        recognition.interimResults = true
        recognition.lang = 'en-IN'

        recognition.onresult = (event) => {
          const result = event.results[event.results.length - 1]
          const text = result[0].transcript
          setTranscript(text)
          if (result.isFinal) {
            onTranscript?.(text)
            setIsRecording(false)
          }
        }

        recognition.onerror = () => {
          setIsRecording(false)
          setTranscript('Voice recognition failed. Please type your query.')
        }

        recognition.onend = () => setIsRecording(false)
        recognition.start()
        setIsRecording(true)
        mediaRecorderRef.current = recognition
        return
      }

      // Fallback: record audio for Groq Whisper API
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      chunksRef.current = []

      mediaRecorder.ondataavailable = (e) => chunksRef.current.push(e.data)
      mediaRecorder.onstop = async () => {
        setIsProcessing(true)
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        try {
          const formData = new FormData()
          formData.append('file', blob, 'recording.webm')
          formData.append('model', 'whisper-large-v3')
          // Send to Groq Whisper endpoint via backend
          const res = await fetch('/api/ai/voice', { method: 'POST', body: formData })
          const data = await res.json()
          setTranscript(data.text || 'Could not transcribe audio')
          onTranscript?.(data.text)
        } catch {
          setTranscript('Transcription failed. Please type instead.')
        }
        setIsProcessing(false)
        stream.getTracks().forEach(t => t.stop())
      }

      mediaRecorder.start()
      mediaRecorderRef.current = mediaRecorder
      setIsRecording(true)
    } catch {
      setTranscript('Microphone access denied. Please type your query.')
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      if (mediaRecorderRef.current.stop) mediaRecorderRef.current.stop()
      setIsRecording(false)
    }
  }

  const handleSend = () => {
    if (transcript.trim()) {
      onSend?.(transcript.trim())
      setTranscript('')
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <button
          onClick={isRecording ? stopRecording : startRecording}
          disabled={isProcessing}
          className={`btn ${isRecording ? 'bg-red-500 text-white hover:bg-red-600' : 'btn-primary'} rounded-full p-3`}
        >
          {isProcessing ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : isRecording ? (
            <MicOff className="w-5 h-5" />
          ) : (
            <Mic className="w-5 h-5" />
          )}
        </button>
        <div className="flex-1">
          <input
            type="text"
            value={transcript}
            onChange={e => setTranscript(e.target.value)}
            placeholder={isRecording ? 'Listening...' : 'Type or speak your query...'}
            className="input"
            onKeyDown={e => e.key === 'Enter' && handleSend()}
          />
        </div>
        <button onClick={handleSend} disabled={!transcript.trim()} className="btn btn-primary">
          <Send className="w-4 h-4" />
        </button>
      </div>
      {isRecording && (
        <div className="flex items-center gap-2 text-sm text-red-500">
          <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
          Recording... Speak now
        </div>
      )}
    </div>
  )
}
