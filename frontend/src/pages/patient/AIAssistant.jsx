import { useState, useRef, useEffect } from 'react'
import { Send, Bot, User, Mic, MicOff, Globe, Laptop, Sparkles, Paperclip, X, FileText } from 'lucide-react'
import toast from 'react-hot-toast'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'

const WELCOME = 'Hello! I\'m your DentaCare AI Assistant. I can help with dental health questions and provide general oral care guidance. How can I help you today?'

const SUGGESTED = [
  'What should I do for tooth sensitivity?',
  'How often should I get a dental checkup?',
  'What is a root canal treatment?',
  'Post-extraction care instructions',
  'How to manage bleeding gums?',
]

const ATTACHMENT_MARKER = '[Attachment]'

const parseAttachmentFromContent = (content = '') => {
  const markerIndex = content.indexOf(ATTACHMENT_MARKER)
  if (markerIndex === -1) return { text: content, attachment: null }
  const text = content.slice(0, markerIndex).trim()
  const raw = content.slice(markerIndex + ATTACHMENT_MARKER.length).trim()
  const [namePart, urlPart] = raw.split('::').map(v => (v || '').trim())
  if (!urlPart) return { text: content, attachment: null }
  return {
    text,
    attachment: {
      name: namePart || 'Attachment',
      url: urlPart,
    },
  }
}

const withAttachment = (text, attachment) => {
  if (!attachment) return text
  const base = (text || '').trim()
  return `${base}${base ? '\n\n' : ''}${ATTACHMENT_MARKER} ${attachment.name} :: ${attachment.url}`
}

export default function AIAssistant() {
  const { user } = useAuthStore()
  const [messages, setMessages] = useState([{ role: 'assistant', content: WELCOME }])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [historyLoading, setHistoryLoading] = useState(true)
  const [mode, setMode] = useState('public')
  const [isListening, setIsListening] = useState(false)
  const [ollamaAvailable, setOllamaAvailable] = useState(false)
  const [attachment, setAttachment] = useState(null)
  const [uploading, setUploading] = useState(false)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Load chat history from Supabase
  useEffect(() => {
    const loadHistory = async () => {
      if (!user?.id) { setHistoryLoading(false); return }
      try {
        const { data, error } = await supabase
          .from('ai_chat_history')
          .select('role, content')
          .eq('patient_id', user.id)
          .order('created_at', { ascending: true })
          .limit(100)
        if (error) throw error
        if (data && data.length > 0) {
          setMessages([{ role: 'assistant', content: WELCOME }, ...data])
        }
      } catch (err) {
        console.error('Failed to load chat history', err)
      } finally {
        setHistoryLoading(false)
      }
    }
    loadHistory()
  }, [user?.id])

  // Check Ollama availability
  useEffect(() => {
    fetch('http://localhost:11434/api/tags')
      .then(r => r.ok ? setOllamaAvailable(true) : setOllamaAvailable(false))
      .catch(() => setOllamaAvailable(false))
  }, [])

  const saveMessages = async (userMsg, assistantMsg) => {
    if (!user?.id) return
    try {
      await supabase.from('ai_chat_history').insert([
        { patient_id: user.id, role: 'user', content: userMsg },
        { patient_id: user.id, role: 'assistant', content: assistantMsg },
      ])
    } catch (err) {
      console.error('Failed to save chat history', err)
    }
  }

  const uploadAttachment = async (file) => {
    if (!user?.id || !file) return null
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const path = `ai-chat/${user.id}/${Date.now()}-${safeName}`
    const { error } = await supabase.storage.from('dental-reports').upload(path, file)
    if (error) throw error
    const { data } = supabase.storage.from('dental-reports').getPublicUrl(path)
    return { name: file.name, url: data?.publicUrl, path }
  }

  const handlePickAttachment = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Max file size is 10MB')
      e.target.value = ''
      return
    }
    setUploading(true)
    try {
      const uploaded = await uploadAttachment(file)
      if (!uploaded?.url) throw new Error('No file URL returned')
      setAttachment(uploaded)
      toast.success('File attached')
    } catch (err) {
      console.error(err)
      toast.error('Failed to upload file')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const getOllamaResponse = async (userMsg) => {
    const response = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'qwen3:8b',
        prompt: `You are a dental health assistant for DentaCare OPD. Answer the following patient question concisely and helpfully. Only answer dental/health-related questions.\n\nQuestion: ${userMsg}`,
        stream: false,
      }),
    })
    if (!response.ok) throw new Error('Ollama request failed')
    const data = await response.json()
    return data.response
  }

  const handleSend = async () => {
    if ((!input.trim() && !attachment) || loading || uploading) return
    const userMsg = input.trim()
    const outgoingAttachment = attachment
    const userMsgWithAttachment = withAttachment(userMsg, outgoingAttachment)
    setInput('')
    setAttachment(null)
    setMessages(prev => [...prev, { role: 'user', content: userMsgWithAttachment }])
    setLoading(true)

    try {
      let assistantResponse = ''

      if (mode === 'private' && ollamaAvailable) {
        assistantResponse = await getOllamaResponse(userMsgWithAttachment)
      } else {
        // Public mode: use OpenRouter (Gemini Flash) if key is set, otherwise use basic dental Q&A
        const openrouterKey = import.meta.env.VITE_OPENROUTER_KEY
        if (openrouterKey) {
          const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${openrouterKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              model: 'google/gemini-flash-1.5',
              messages: [
                { role: 'system', content: 'You are a dental health assistant for DentaCare OPD. Answer patient questions about dental health concisely and helpfully. Only answer dental and general health related questions. Keep answers under 200 words. If the message includes an attachment link, acknowledge that you cannot diagnose from file alone and recommend clinical review.' },
                ...messages.slice(-6).filter(m => m.role !== 'assistant' || m.content !== WELCOME),
                { role: 'user', content: userMsgWithAttachment },
              ],
            }),
          })
          if (!res.ok) throw new Error('OpenRouter API failed')
          const data = await res.json()
          assistantResponse = data.choices?.[0]?.message?.content || 'I could not generate a response. Please try again.'
        } else {
          // Fallback: basic dental Q&A without external API
          assistantResponse = getDentalResponse(userMsg)
        }
      }

      setMessages(prev => [...prev, { role: 'assistant', content: assistantResponse }])
      await saveMessages(userMsgWithAttachment, assistantResponse)
    } catch (err) {
      console.error(err)
      const fallback = getDentalResponse(userMsg)
      setMessages(prev => [...prev, { role: 'assistant', content: fallback }])
      await saveMessages(userMsgWithAttachment, fallback)
    } finally {
      setLoading(false)
    }
  }

  const getDentalResponse = (msg) => {
    const lower = msg.toLowerCase()
    if (lower.includes('sensitiv')) {
      return 'Tooth sensitivity is often caused by enamel erosion, gum recession, or exposed dentin. Recommendations:\n\n• Use a desensitizing toothpaste (e.g., Sensodyne)\n• Avoid acidic foods and beverages\n• Use a soft-bristled toothbrush\n• Avoid brushing too hard\n\nIf sensitivity is severe or persistent beyond 2 weeks, please book an appointment with your dentist.'
    }
    if (lower.includes('checkup') || lower.includes('check-up') || lower.includes('how often')) {
      return 'The standard recommendation is a dental checkup every 6 months. However, your dentist may recommend more frequent visits based on:\n\n• Gum disease risk\n• Cavity history\n• Dry mouth or other conditions\n\nRegular checkups help detect cavities, gum disease, and oral cancer early.'
    }
    if (lower.includes('root canal') || lower.includes('rct')) {
      return 'A root canal (endodontic treatment) saves a severely infected or damaged tooth:\n\n1. Local anesthesia is applied\n2. The pulp (nerve tissue) is removed\n3. Canals are cleaned and shaped\n4. Filled with gutta-percha\n5. Crowned for protection\n\nModern root canals are largely painless. Recovery is typically 1-2 days.'
    }
    if (lower.includes('extraction') || lower.includes('pulled') || lower.includes('removed')) {
      return 'Post-extraction care:\n\n• Bite on gauze for 30-45 minutes\n• Avoid rinsing, spitting, or straws for 24 hours\n• Apply ice packs to reduce swelling\n• Take prescribed medications\n• Eat soft foods (yogurt, soup, mashed potatoes)\n• Avoid smoking and alcohol for 72 hours\n• Call your dentist if bleeding doesn\'t stop after 1-2 hours'
    }
    if (lower.includes('bleed') || lower.includes('gum')) {
      return 'Bleeding gums are often a sign of gingivitis (early gum disease). Steps to address it:\n\n• Brush twice daily with a soft brush\n• Floss daily — bleeding often improves within 2 weeks of regular flossing\n• Use an antiseptic mouthwash\n• Schedule a professional cleaning\n\nIf gums bleed spontaneously or heavily, please see your dentist promptly.'
    }
    return 'Thank you for your question. For personalized dental advice, I recommend:\n\n• Booking an appointment with your dentist for a proper examination\n• Maintaining twice-daily brushing and daily flossing\n• Limiting sugary foods and drinks\n\nWould you like help booking an appointment?'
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
      setInput(e.results[0][0].transcript)
      setIsListening(false)
    }
    recognition.onerror = () => {
      setIsListening(false)
      toast.error('Voice recognition failed')
    }
    recognition.onend = () => setIsListening(false)
  }

  const clearHistory = async () => {
    if (!user?.id) return
    try {
      await supabase.from('ai_chat_history').delete().eq('patient_id', user.id)
      setMessages([{ role: 'assistant', content: WELCOME }])
      toast.success('Chat history cleared')
    } catch (err) {
      console.error(err)
      toast.error('Failed to clear history')
    }
  }

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" /> AI Assistant
          </h1>
          <p className="page-subtitle">Ask dental health questions — history saved automatically</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={clearHistory} className="btn btn-ghost text-xs text-text-muted">
            Clear history
          </button>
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
      </div>

      {/* Chat Area */}
      <div className="flex-1 card overflow-hidden flex flex-col">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {historyLoading ? (
            <div className="text-center text-text-muted text-sm pt-4">Loading chat history...</div>
          ) : (
              messages.map((msg, i) => {
                const parsed = parseAttachmentFromContent(msg.content)
                return (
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
                  <div className="whitespace-pre-wrap">{parsed.text}</div>
                  {parsed.attachment?.url && (
                    <a
                      href={parsed.attachment.url}
                      target="_blank"
                      rel="noreferrer"
                      className={`mt-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs ${
                        msg.role === 'user' ? 'bg-white/20 text-white hover:bg-white/30' : 'bg-white text-primary hover:bg-gray-100'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      {parsed.attachment.name}
                    </a>
                  )}
                </div>
              </div>
                )
              })
          )}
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
        {messages.length <= 1 && !historyLoading && (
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
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handlePickAttachment}
            accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.doc,.docx"
          />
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
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading || loading}
              className="p-2.5 rounded-xl bg-surface-alt text-text-secondary hover:bg-gray-200 disabled:opacity-60"
              title="Attach file"
            >
              <Paperclip className="w-5 h-5" />
            </button>
            <button onClick={handleSend} disabled={(!input.trim() && !attachment) || loading || uploading}
              className="btn btn-primary px-4">
              <Send className="w-4 h-4" />
            </button>
          </div>
          {attachment && (
            <div className="mt-2 inline-flex items-center gap-2 rounded-lg bg-surface-alt px-2 py-1 text-xs text-text-secondary">
              <FileText className="w-3.5 h-3.5" />
              <span className="max-w-[240px] truncate">{attachment.name}</span>
              <button onClick={() => setAttachment(null)} className="hover:text-danger" title="Remove attachment">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {uploading && <p className="text-[10px] text-text-muted mt-2">Uploading attachment...</p>}
          <p className="text-[10px] text-text-muted mt-2 text-center">
            {mode === 'public' ? 'Public AI — set VITE_OPENROUTER_KEY for cloud AI, or uses built-in dental Q&A' : 'Private mode — using local Ollama (Qwen3:8b), data stays on device'}
          </p>
        </div>
      </div>
    </div>
  )
}
