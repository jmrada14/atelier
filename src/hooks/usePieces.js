import { useQuery, useMutation } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { useAuth } from '../context/AuthContext'

export function usePieces() {
  const { sessionToken } = useAuth()

  const pieces = useQuery(
    api.pieces.list,
    sessionToken ? { sessionToken } : 'skip'
  ) || []

  const createPiece = useMutation(api.pieces.create)
  const updatePieceMutation = useMutation(api.pieces.update)
  const removePiece = useMutation(api.pieces.remove)
  const addNoteMutation = useMutation(api.pieces.addNote)
  const updateNoteMutation = useMutation(api.pieces.updateNote)
  const deleteNoteMutation = useMutation(api.pieces.deleteNote)
  const addImageMutation = useMutation(api.pieces.addImage)
  const deleteImageMutation = useMutation(api.pieces.deleteImage)
  const generateUploadUrl = useMutation(api.files.generateUploadUrl)

  const addPiece = async (pieceData) => {
    const result = await createPiece({
      sessionToken,
      title: pieceData.title.trim(),
      deadline: pieceData.deadline || undefined,
      status: pieceData.status || 'not-started',
      type: pieceData.type || 'gallery',
      medium: pieceData.medium?.trim() || undefined,
      dimensions: pieceData.dimensions?.trim() || undefined,
    })
    return { id: result.id, ...pieceData }
  }

  const updatePiece = async (id, updates) => {
    await updatePieceMutation({
      sessionToken,
      id,
      ...(updates.title !== undefined && { title: updates.title.trim() }),
      ...(updates.deadline !== undefined && { deadline: updates.deadline }),
      ...(updates.status !== undefined && { status: updates.status }),
      ...(updates.type !== undefined && { type: updates.type }),
      ...(updates.medium !== undefined && { medium: updates.medium.trim() }),
      ...(updates.dimensions !== undefined && { dimensions: updates.dimensions.trim() }),
    })
  }

  const deletePiece = async (id, options = {}) => {
    await removePiece({
      sessionToken,
      id,
      ...(options.preserveStorageIds?.length
        ? { preserveStorageIds: options.preserveStorageIds }
        : {}),
    })
  }

  const addNote = async (pieceId, noteText) => {
    await addNoteMutation({
      sessionToken,
      pieceId,
      text: noteText.trim(),
    })
  }

  const updateNote = async (pieceId, noteId, noteText) => {
    await updateNoteMutation({
      sessionToken,
      noteId,
      text: noteText.trim(),
    })
  }

  const deleteNote = async (pieceId, noteId) => {
    await deleteNoteMutation({
      sessionToken,
      noteId,
    })
  }

  const uploadImage = async (pieceId, file, caption) => {
    const uploadUrl = await generateUploadUrl({ sessionToken })
    const result = await fetch(uploadUrl, {
      method: 'POST',
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
      body: file,
    })

    if (!result.ok) {
      throw new Error('Image upload failed')
    }

    const { storageId } = await result.json()
    await addImageMutation({
      sessionToken,
      pieceId,
      storageId,
      caption,
    })
    return { success: true, storageId }
  }

  const addImage = async (pieceId, imageData) => {
    if (imageData.file) {
      return await uploadImage(pieceId, imageData.file, imageData.caption)
    }
    if (!imageData.url) {
      throw new Error('No image file or URL provided')
    }
    await addImageMutation({
      sessionToken,
      pieceId,
      url: imageData.url,
      caption: imageData.caption,
    })
  }

  const deleteImage = async (pieceId, imageId) => {
    await deleteImageMutation({
      sessionToken,
      imageId,
    })
  }

  return {
    pieces,
    addPiece,
    updatePiece,
    deletePiece,
    addNote,
    updateNote,
    deleteNote,
    addImage,
    uploadImage,
    deleteImage,
  }
}
