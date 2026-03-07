import { useState, useRef } from 'react'
import { Upload as UploadIcon, X, FileText, Image, Check, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuthStore } from '../../store/authStore'
import { supabase } from '../../lib/supabase'

export default function Upload() {
  const { user } = useAuthStore()
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)

  const handleDrop = (e) => {
    e.preventDefault()
    const dropped = Array.from(e.dataTransfer.files)
    addFiles(dropped)
  }

  const handleSelect = (e) => {
    const selected = Array.from(e.target.files)
    addFiles(selected)
  }

  const addFiles = (newFiles) => {
    const valid = newFiles.filter(f => {
      const mb = f.size / 1024 / 1024
      if (mb > 10) { toast.error(`${f.name} exceeds 10MB limit`); return false }
      return true
    })
    setFiles(prev => [...prev, ...valid.map(f => ({ file: f, id: Math.random().toString(36).slice(2), status: 'pending' }))])
  }

  const removeFile = (id) => setFiles(prev => prev.filter(f => f.id !== id))

  const handleUpload = async () => {
    if (!user) {
      toast.error('You must be logged in')
      return
    }

    setUploading(true)
    for (let i = 0; i < files.length; i++) {
      const f = files[i]
      if (f.status === 'done') continue

      try {
        setFiles(prev => prev.map(p => p.id === f.id ? { ...p, status: 'uploading' } : p))

        const fileExt = f.file.name.split('.').pop()
        const fileName = `${user.id}-${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`
        const filePath = `${user.id}/${fileName}`

        const { error: uploadError, data } = await supabase.storage
          .from('reports')
          .upload(filePath, f.file, {
            cacheControl: '3600',
            upsert: false
          })

        if (uploadError) throw uploadError

        const { data: publicUrlObj } = supabase.storage
          .from('reports')
          .getPublicUrl(filePath)

        const { error: dbError } = await supabase.from('patient_reports').insert({
          patient_id: user.id,
          file_name: f.file.name,
          file_url: publicUrlObj.publicUrl,
          file_type: fileExt,
          category: 'Report'
        })

        if (dbError) throw dbError

        setFiles(prev => prev.map(p => p.id === f.id ? { ...p, status: 'done' } : p))
      } catch (err) {
        console.error(err)
        toast.error(`Failed to upload ${f.file.name}`)
        setFiles(prev => prev.map(p => p.id === f.id ? { ...p, status: 'error' } : p))
      }
    }

    setUploading(false)
    if (files.some(f => f.status === 'error')) {
      toast.error('Some files failed to upload')
    } else {
      toast.success('All files uploaded successfully!')
      setTimeout(() => setFiles([]), 2000)
    }
  }

  const getIcon = (name) => {
    const ext = name.split('.').pop()?.toLowerCase()
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return <Image className="w-5 h-5 text-blue-500" />
    return <FileText className="w-5 h-5 text-orange-500" />
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Upload Reports</h1>
          <p className="page-subtitle">Upload your dental reports, X-rays, or prescriptions for AI analysis</p>
        </div>
      </div>

      {/* Drop Zone */}
      <div
        onDrop={handleDrop}
        onDragOver={e => e.preventDefault()}
        onClick={() => fileRef.current?.click()}
        className="card border-2 border-dashed border-border hover:border-primary/50 transition-colors cursor-pointer p-12 text-center"
      >
        <input ref={fileRef} type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.dcm" onChange={handleSelect} className="hidden" />
        <UploadIcon className="w-12 h-12 text-text-muted mx-auto mb-4" />
        <p className="text-text font-medium">Drop files here or click to browse</p>
        <p className="text-sm text-text-secondary mt-1">Supports PDF, JPEG, PNG, DICOM (max 10MB each)</p>
      </div>

      {/* Files */}
      {files.length > 0 && (
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h3 className="font-semibold text-text">{files.length} file(s) selected</h3>
            <button onClick={handleUpload} disabled={uploading} className="btn btn-primary btn-sm">
              {uploading ? 'Uploading...' : 'Upload All'}
            </button>
          </div>
          <div className="divide-y divide-border">
            {files.map(f => (
              <div key={f.id} className="flex items-center gap-3 px-6 py-3">
                {getIcon(f.file.name)}
                <div className="flex-1">
                  <p className="text-sm font-medium text-text truncate">{f.file.name}</p>
                  <p className="text-xs text-text-muted">{(f.file.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
                {f.status === 'done' ? (
                  <Check className="w-5 h-5 text-success" />
                ) : f.status === 'uploading' ? (
                  <span className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                ) : (
                  <button onClick={() => removeFile(f.id)} className="p-1 hover:bg-gray-100 rounded">
                    <X className="w-4 h-4 text-text-muted" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Info */}
      <div className="bg-surface-alt rounded-lg p-4 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-info shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-text">After uploading</p>
          <p className="text-xs text-text-secondary mt-0.5">
            Your reports will be available in the AI Assistant for analysis. You can choose between public AI (OpenRouter) or private analysis (local Ollama model).
          </p>
        </div>
      </div>
    </div>
  )
}
