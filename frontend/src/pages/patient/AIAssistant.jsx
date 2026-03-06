import { useState, useRef, useEffect } from 'react'
import { Send, Bot, User, Mic, MicOff, Globe, Laptop, Loader2, Sparkles, Volume2 } from 'lucide-react'
import toast from 'react-hot-toast'

const SUGGESTED = [
  'What should I do for tooth sensitivity?',
  'How often should I get a dental checkup?',
  'Explain my OPG report findings',
  'What is a root canal treatment?',
  'Post-extraction care instructions',
]

export default function AIAssistant() {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hello! I\'m your DentaCare AI Assistant. I can help with dental health questions, explain your reports, and provide general oral care guidance. How can I help you today?' }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [mode, setMode] = useState('public') // 'public' or 'private'
  const [isListening, setIsListening] = useState(false)
  const [ollamaAvailable, setOllamaAvailable] = useState(false)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Check Ollama availability
  useEffect(() => {
    fetch('http://localhost:11434/api/tags')
      .then(r => r.ok ? setOllamaAvailable(true) : setOllamaAvailable(false))
      .catch(() => setOllamaAvailable(false))
  }, [])

  const handleSend = async () => {
    if (!input.trim() || loading) return
    const userMsg = input.trim()
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: userMsg }])
    setLoading(true)

    // Simulated AI response
    await new Promise(r => setTimeout(r, 1500))

    const responses = {
      'sensitivity': 'Tooth sensitivity can be caused by enamel erosion, gum recession, or cavities. Here are some recommendations:\n\n1. Use a desensitizing toothpaste (e.g., Sensodyne)\n2. Avoid acidic foods and drinks\n3. Use a soft-bristled toothbrush\n4. Don\'t brush too aggressively\n5. Visit your dentist if sensitivity persists for more than 2 weeks\n\nIf the pain is severe or sudden, please book an appointment immediately.',
      'checkup': 'The American Dental Association recommends dental checkups every 6 months. However, your dentist may suggest more frequent visits based on your oral health needs. Regular checkups help detect:\n\n- Early cavities\n- Gum disease\n- Oral cancer\n- Bite problems\n\nYour last visit was on Feb 14, 2026. Your next recommended checkup is around Aug 14, 2026.',
      'root canal': 'A root canal (endodontic treatment) is a procedure to save a severely damaged or infected tooth. Here\'s what happens:\n\n1. **Diagnosis**: X-ray to assess infection\n2. **Anesthesia**: Local numbing of the area\n3. **Access**: Opening the tooth crown\n4. **Cleaning**: Removing infected pulp tissue\n5. **Shaping**: Cleaning and shaping root canals\n6. **Filling**: Sealing with gutta-percha\n7. **Crown**: Placing a protective crown\n\nRecovery usually takes 1-2 days. Modern RCTs are largely painless!',
    }

    let response = 'Based on your question, I\'d recommend consulting with your dentist for personalized advice. In the meantime, maintain good oral hygiene with twice-daily brushing and daily flossing. Would you like me to help you book an appointment?'
    const lower = userMsg.toLowerCase()
    if (lower.includes('sensitiv')) response = responses.sensitivity
    else if (lower.includes('checkup') || lower.includes('check-up') || lower.includes('often')) response = responses.checkup
    else if (lower.includes('root canal') || lower.includes('rct')) response = responses['root canal']

    setMessages(prev => [...prev, { role: 'assistant', content: response }])
    setLoading(false)
  }

  const handleVoice = () => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      toast.error('Speech recognition not supported in this browser')
      return
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SpeechRecognition()
    recognition.lang = 'en-US'
    recognition.interimResults = false

    if (isListening) return

    setIsListening(true)
    recognition.start()

    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript
      setInput(transcript)
      setIsListening(false)
    }
    recognition.onerror = () => {
      setIsListening(false)
      toast.error('Voice recognition failed')
    }
    recognition.onend = () => setIsListening(false)
  }

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" /> AI Assistant
          </h1>
          <p className="page-subtitle">Ask dental health questions or analyze reports</p>
        </div>
        {/* Mode Toggle */}
        <div className="flex bg-surface-alt rounded-lg p-1">
          <button onClick={() => setMode('public')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              mode === 'public' ? 'bg-white shadow-sm text-text' : 'text-text-secondary'
            }`}>
            <Globe className="w-3.5 h-3.5" /> Public AI
          </button>
          <button onClick={() => { if (!ollamaAvailable) toast.error('Ollama not running on localhost:11434'); else setMode('private') }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              mode === 'private' ? 'bg-white shadow-sm text-text' : 'text-text-secondary'
            }`}>
            <Laptop className="w-3.5 h-3.5" /> Private
            {!ollamaAvailable && <span className="w-1.5 h-1.5 rounded-full bg-red-400" />}
          </button>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 card overflow-hidden flex flex-col">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                msg.role === 'user' ? 'bg-primary text-white' : 'bg-gradient-to-br from-violet-500 to-blue-500 text-white'
              }`}>
                {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-primary text-white rounded-br-md'
                  : 'bg-surface-alt text-text rounded-bl-md'
              }`}>
                <div className="whitespace-pre-wrap">{msg.content}</div>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-blue-500 text-white flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-surface-alt rounded-2xl rounded-bl-md px-4 py-3">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-text-muted rounded-full animate-bounce" style={{animationDelay: '0ms'}} />
                  <span className="w-2 h-2 bg-text-muted rounded-full animate-bounce" style={{animationDelay: '150ms'}} />
                  <span className="w-2 h-2 bg-text-muted rounded-full animate-bounce" style={{animationDelay: '300ms'}} />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggestions */}
        {messages.length <= 1 && (
          <div className="px-4 pb-2">
            <p className="text-xs text-text-muted mb-2">Suggested questions:</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED.map((s, i) => (
                <button key={i} onClick={() => setInput(s)}
                  className="px-3 py-1.5 bg-surface-alt rounded-full text-xs text-text-secondary hover:bg-gray-200 transition-colors">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="p-4 border-t border-border">
          <div className="flex gap-2">
            <button onClick={handleVoice}
              className={`p-2.5 rounded-xl transition-colors ${isListening ? 'bg-danger text-white animate-pulse' : 'bg-surface-alt text-text-secondary hover:bg-gray-200'}`}>
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              placeholder="Type your question..."
              className="input flex-1"
            />
            <button onClick={handleSend} disabled={!input.trim() || loading}
              className="btn btn-primary px-4">
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[10px] text-text-muted mt-2 text-center">
            {mode === 'public' ? 'Using OpenRouter (Gemini) - data sent to cloud' : 'Using local Ollama (Qwen3:8b) - data stays on device'}
          </p>
        </div>
      </div>
    </div>
  )
}
