import React, { useState, useRef } from 'react';
import {
  Card,
  CardHeader,
  CardContent,
  CardActions,
  Avatar,
  IconButton,
  Typography,
  Box,
  Collapse,
  TextField,
  Button,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  LinearProgress,
  ImageList,
  ImageListItem,
  ImageListItemBar,
  Alert,
} from '@mui/material';
import {
  Favorite,
  FavoriteBorder,
  ChatBubbleOutline,
  Send,
  Delete,
  Edit,
  Close,
  ChevronLeft,
  ChevronRight,
  AddPhotoAlternate,
  ZoomIn,
} from '@mui/icons-material';
import type { Post, PostImage } from '../../types';
import { useAuth } from '../../context/useAuth';
import { postService } from '../../services/postService';

interface ImagePreview {
  file: File;
  preview: string;
}

interface PostCardProps {
  post: Post;
  onUpdate: (updatedPost: Post) => void;
  onDelete: (postId: string) => void;
}

const PostCard: React.FC<PostCardProps> = ({ post, onUpdate, onDelete }) => {
  const { user } = useAuth();
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  
  // Edit states
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editContent, setEditContent] = useState(post.content || '');
  const [existingImages, setExistingImages] = useState<PostImage[]>(post.images || []);
  const [imagesToDelete, setImagesToDelete] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<ImagePreview[]>([]);
  const [editLoading, setEditLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [editError, setEditError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Image viewer state
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerImageIndex, setViewerImageIndex] = useState(0);

  const isLiked = user ? post.likes.users.includes(user.username) : false;
  const isOwner = user && post.author === user._id;

  const handleLike = async () => {
    if (!user) return;
    
    try {
      const result = await postService.likePost(post._id);
      onUpdate({
        ...post,
        likes: result.likes,
      });
    } catch (error) {
      console.error('Failed to like post:', error);
    }
  };

  const handleComment = async () => {
    if (!commentText.trim() || !user) return;
    
    setLoading(true);
    try {
      const newComment = await postService.addComment(post._id, commentText);
      onUpdate({
        ...post,
        comments: [...post.comments, newComment],
      });
      setCommentText('');
    } catch (error) {
      console.error('Failed to add comment:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    
    try {
      await postService.deletePost(post._id);
      onDelete(post._id);
    } catch (error) {
      console.error('Failed to delete post:', error);
    }
  };

  // Edit handlers
  const openEditDialog = () => {
    setEditContent(post.content || '');
    setExistingImages(post.images || []);
    setImagesToDelete([]);
    setNewImages([]);
    setEditError('');
    setEditDialogOpen(true);
  };

  const closeEditDialog = () => {
    // Cleanup new image previews
    newImages.forEach((img) => URL.revokeObjectURL(img.preview));
    setEditDialogOpen(false);
  };

  const handleMarkImageForDelete = (publicId: string) => {
    setImagesToDelete((prev) => [...prev, publicId]);
    setExistingImages((prev) => prev.filter((img) => img.publicId !== publicId));
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const totalImages = existingImages.length + newImages.length;
    const remainingSlots = 5 - totalImages;
    
    if (remainingSlots <= 0) {
      setEditError('Maximum 5 images allowed');
      return;
    }

    const fileArray = Array.from(files).slice(0, remainingSlots);
    const validFiles: ImagePreview[] = [];

    fileArray.forEach((file) => {
      if (!file.type.startsWith('image/')) {
        setEditError('Only image files are allowed');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setEditError('Image size must be less than 5MB');
        return;
      }
      validFiles.push({
        file,
        preview: URL.createObjectURL(file),
      });
    });

    setNewImages((prev) => [...prev, ...validFiles]);
    setEditError('');

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeNewImage = (index: number) => {
    setNewImages((prev) => {
      const updated = [...prev];
      URL.revokeObjectURL(updated[index].preview);
      updated.splice(index, 1);
      return updated;
    });
  };

  const handleSaveEdit = async () => {
    if (!editContent.trim() && existingImages.length === 0 && newImages.length === 0) {
      setEditError('Post must have content or at least one image');
      return;
    }

    setEditLoading(true);
    setUploadProgress(0);
    setEditError('');

    try {
      const updatedPost = await postService.updatePost(
        post._id,
        {
          content: editContent.trim(),
          images: newImages.length > 0 ? newImages.map((img) => img.file) : undefined,
          imagesToDelete: imagesToDelete.length > 0 ? imagesToDelete : undefined,
        },
        (progress) => setUploadProgress(progress)
      );

      // Cleanup
      newImages.forEach((img) => URL.revokeObjectURL(img.preview));
      onUpdate(updatedPost);
      setEditDialogOpen(false);
    } catch (err) {
      if (err instanceof Error) {
        setEditError(err.message);
      } else {
        setEditError('Failed to update post');
      }
    } finally {
      setEditLoading(false);
      setUploadProgress(0);
    }
  };

  // Image carousel navigation
  const nextImage = () => {
    if (post.images && post.images.length > 0) {
      setCurrentImageIndex((prev) => (prev + 1) % post.images.length);
    }
  };

  const prevImage = () => {
    if (post.images && post.images.length > 0) {
      setCurrentImageIndex((prev) => (prev - 1 + post.images.length) % post.images.length);
    }
  };

  // Image viewer handlers
  const openImageViewer = (index: number) => {
    setViewerImageIndex(index);
    setViewerOpen(true);
  };

  const closeImageViewer = () => {
    setViewerOpen(false);
  };

  const viewerNextImage = () => {
    if (post.images && post.images.length > 0) {
      setViewerImageIndex((prev) => (prev + 1) % post.images.length);
    }
  };

  const viewerPrevImage = () => {
    if (post.images && post.images.length > 0) {
      setViewerImageIndex((prev) => (prev - 1 + post.images.length) % post.images.length);
    }
  };

  // Handle keyboard navigation in viewer
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') viewerNextImage();
    else if (e.key === 'ArrowLeft') viewerPrevImage();
    else if (e.key === 'Escape') closeImageViewer();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const totalEditImages = existingImages.length + newImages.length;

  return (
    <>
      <Card sx={{ mb: 2, borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
        <CardHeader
          avatar={
            <Avatar sx={{ bgcolor: '#1976d2' }} src={post.authorProfilePicture}>
              {post.authorUsername?.charAt(0).toUpperCase()}
            </Avatar>
          }
          action={
            isOwner && (
              <Box>
                <IconButton onClick={openEditDialog} color="primary">
                  <Edit />
                </IconButton>
                <IconButton onClick={handleDelete} color="error">
                  <Delete />
                </IconButton>
              </Box>
            )
          }
          title={
            <Typography variant="subtitle1" fontWeight={600}>
              {post.authorUsername}
            </Typography>
          }
          subheader={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
              <Typography variant="caption" color="textSecondary">
                {formatDate(post.createdAt)}
              </Typography>
              {post.isEdited && (
                <Typography
                  variant="caption"
                  sx={{
                    color: 'text.secondary',
                    fontStyle: 'italic',
                    display: 'flex',
                    alignItems: 'center',
                    '&::before': {
                      content: '"•"',
                      mx: 0.5,
                    },
                  }}
                  title={post.editedAt ? `Edited on ${new Date(post.editedAt).toLocaleString()}` : 'Edited'}
                >
                  edited{post.editedAt && ` ${formatDate(post.editedAt)}`}
                </Typography>
              )}
            </Box>
          }
        />

        {post.content && (
          <CardContent sx={{ pt: 0, pb: 1 }}>
            <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
              {post.content}
            </Typography>
          </CardContent>
        )}

        {/* Image Carousel */}
        {post.images && post.images.length > 0 && (
          <Box sx={{ position: 'relative', px: 2, pb: 1 }}>
            <Box
              sx={{
                position: 'relative',
                borderRadius: 3,
                overflow: 'hidden',
                bgcolor: '#000',
                cursor: 'pointer',
              }}
              onClick={() => openImageViewer(currentImageIndex)}
            >
              <img
                src={post.images[currentImageIndex]?.url}
                alt={`Post image ${currentImageIndex + 1}`}
                style={{
                  width: '100%',
                  maxHeight: 400,
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
              
              {/* Zoom indicator */}
              <Box
                sx={{
                  position: 'absolute',
                  bottom: 12,
                  right: 12,
                  bgcolor: 'rgba(0,0,0,0.6)',
                  borderRadius: 1,
                  px: 1,
                  py: 0.5,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.5,
                }}
              >
                <ZoomIn sx={{ color: 'white', fontSize: 18 }} />
                <Typography variant="caption" sx={{ color: 'white' }}>
                  Click to view
                </Typography>
              </Box>
              
              {/* Navigation arrows */}
              {post.images.length > 1 && (
                <>
                  <IconButton
                    onClick={(e) => { e.stopPropagation(); prevImage(); }}
                    sx={{
                      position: 'absolute',
                      left: 8,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      bgcolor: 'rgba(255,255,255,0.8)',
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.95)' },
                    }}
                    size="small"
                  >
                    <ChevronLeft />
                  </IconButton>
                  <IconButton
                    onClick={(e) => { e.stopPropagation(); nextImage(); }}
                    sx={{
                      position: 'absolute',
                      right: 8,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      bgcolor: 'rgba(255,255,255,0.8)',
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.95)' },
                    }}
                    size="small"
                  >
                    <ChevronRight />
                  </IconButton>
                  
                  {/* Image indicators */}
                  <Box
                    sx={{
                      position: 'absolute',
                      bottom: 12,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      display: 'flex',
                      gap: 0.5,
                    }}
                  >
                    {post.images.map((_, idx) => (
                      <Box
                        key={idx}
                        onClick={(e) => { e.stopPropagation(); setCurrentImageIndex(idx); }}
                        sx={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          bgcolor: idx === currentImageIndex ? 'white' : 'rgba(255,255,255,0.5)',
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                        }}
                      />
                    ))}
                  </Box>
                </>
              )}
            </Box>
          </Box>
        )}

        <CardActions sx={{ px: 2, justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <IconButton onClick={handleLike} disabled={!user}>
                {isLiked ? (
                  <Favorite sx={{ color: '#e91e63' }} />
                ) : (
                  <FavoriteBorder />
                )}
              </IconButton>
              <Typography variant="body2" color="textSecondary">
                {post.likes.count}
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <IconButton onClick={() => setShowComments(!showComments)}>
                <ChatBubbleOutline />
              </IconButton>
              <Typography variant="body2" color="textSecondary">
                {post.comments.length}
              </Typography>
            </Box>
          </Box>
        </CardActions>

        <Collapse in={showComments}>
          <Divider />
          <Box sx={{ p: 2 }}>
            {/* Comment Input */}
            {user && (
              <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                <Avatar sx={{ width: 32, height: 32, bgcolor: '#1976d2' }}>
                  {user.username?.charAt(0).toUpperCase()}
                </Avatar>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Write a comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleComment()}
                  InputProps={{
                    sx: { borderRadius: 3 },
                  }}
                />
                <Button
                  variant="contained"
                  size="small"
                  onClick={handleComment}
                  disabled={!commentText.trim() || loading}
                  sx={{ minWidth: 'auto', borderRadius: 2 }}
                >
                  <Send fontSize="small" />
                </Button>
              </Box>
            )}

            {/* Comments List */}
            {post.comments.length > 0 ? (
              <Box sx={{ maxHeight: 300, overflow: 'auto' }}>
                {post.comments.map((comment) => (
                  <Box
                    key={comment._id}
                    sx={{
                      display: 'flex',
                      gap: 1,
                      mb: 1.5,
                      p: 1,
                      bgcolor: '#f5f5f5',
                      borderRadius: 2,
                    }}
                  >
                    <Avatar sx={{ width: 28, height: 28, bgcolor: '#1976d2', fontSize: 14 }}>
                      {comment.username?.charAt(0).toUpperCase()}
                    </Avatar>
                    <Box>
                      <Typography variant="body2" fontWeight={600}>
                        {comment.username}
                      </Typography>
                      <Typography variant="body2">{comment.text}</Typography>
                      <Typography variant="caption" color="textSecondary">
                        {formatDate(comment.createdAt)}
                      </Typography>
                    </Box>
                  </Box>
                ))}
              </Box>
            ) : (
              <Typography variant="body2" color="textSecondary" align="center">
                No comments yet. Be the first to comment!
              </Typography>
            )}
          </Box>
        </Collapse>
      </Card>

      {/* Edit Dialog */}
      <Dialog 
        open={editDialogOpen} 
        onClose={closeEditDialog} 
        maxWidth="sm" 
        fullWidth
        disableRestoreFocus
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            Edit Post
            <IconButton onClick={closeEditDialog} disabled={editLoading}>
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          {editError && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setEditError('')}>
              {editError}
            </Alert>
          )}

          {editLoading && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Updating... {uploadProgress}%
              </Typography>
              <LinearProgress variant="determinate" value={uploadProgress} />
            </Box>
          )}

          <TextField
            fullWidth
            multiline
            rows={4}
            placeholder="What's on your mind?"
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            disabled={editLoading}
            autoFocus
            sx={{ mb: 2 }}
          />

          {/* Existing Images */}
          {existingImages.length > 0 && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Current Images ({existingImages.length})
              </Typography>
              <ImageList cols={3} rowHeight={120} gap={8}>
                {existingImages.map((img) => (
                  <ImageListItem key={img.publicId}>
                    <img
                      src={img.url}
                      alt="Post image"
                      style={{ height: '100%', objectFit: 'cover', borderRadius: 8 }}
                    />
                    <ImageListItemBar
                      sx={{ background: 'transparent' }}
                      position="top"
                      actionIcon={
                        <IconButton
                          sx={{
                            color: 'white',
                            bgcolor: 'rgba(211,47,47,0.8)',
                            m: 0.5,
                            '&:hover': { bgcolor: 'rgba(211,47,47,1)' },
                          }}
                          size="small"
                          onClick={() => handleMarkImageForDelete(img.publicId)}
                          disabled={editLoading}
                        >
                          <Delete fontSize="small" />
                        </IconButton>
                      }
                    />
                  </ImageListItem>
                ))}
              </ImageList>
            </Box>
          )}

          {/* New Images Preview */}
          {newImages.length > 0 && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                New Images ({newImages.length})
              </Typography>
              <ImageList cols={3} rowHeight={120} gap={8}>
                {newImages.map((img, index) => (
                  <ImageListItem key={index}>
                    <img
                      src={img.preview}
                      alt={`New ${index + 1}`}
                      style={{ height: '100%', objectFit: 'cover', borderRadius: 8 }}
                    />
                    <ImageListItemBar
                      sx={{ background: 'transparent' }}
                      position="top"
                      actionIcon={
                        <IconButton
                          sx={{
                            color: 'white',
                            bgcolor: 'rgba(0,0,0,0.5)',
                            m: 0.5,
                            '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' },
                          }}
                          size="small"
                          onClick={() => removeNewImage(index)}
                          disabled={editLoading}
                        >
                          <Close fontSize="small" />
                        </IconButton>
                      }
                    />
                  </ImageListItem>
                ))}
              </ImageList>
            </Box>
          )}

          {/* Hidden file input */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            accept="image/*"
            multiple
            style={{ display: 'none' }}
          />

          <Button
            variant="outlined"
            startIcon={<AddPhotoAlternate />}
            onClick={() => fileInputRef.current?.click()}
            disabled={editLoading || totalEditImages >= 5}
            fullWidth
          >
            Add Images ({totalEditImages}/5)
          </Button>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeEditDialog} disabled={editLoading}>
            Cancel
          </Button>
          <Button
            onClick={handleSaveEdit}
            variant="contained"
            disabled={editLoading || (!editContent.trim() && totalEditImages === 0)}
          >
            {editLoading ? <CircularProgress size={24} /> : 'Save Changes'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Full Screen Image Viewer */}
      <Dialog
        open={viewerOpen}
        onClose={closeImageViewer}
        maxWidth={false}
        fullWidth
        onKeyDown={handleKeyDown}
        disableRestoreFocus
        PaperProps={{
          sx: {
            bgcolor: 'rgba(0,0,0,0.95)',
            maxWidth: '100vw',
            maxHeight: '100vh',
            m: 0,
            width: '100vw',
            height: '100vh',
          },
        }}
      >
        <Box
          sx={{
            position: 'relative',
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Close button */}
          <IconButton
            onClick={closeImageViewer}
            sx={{
              position: 'absolute',
              top: 16,
              right: 16,
              color: 'white',
              bgcolor: 'rgba(255,255,255,0.1)',
              zIndex: 10,
              '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' },
            }}
          >
            <Close />
          </IconButton>

          {/* Image counter */}
          {post.images && post.images.length > 1 && (
            <Typography
              variant="body2"
              sx={{
                position: 'absolute',
                top: 20,
                left: '50%',
                transform: 'translateX(-50%)',
                color: 'white',
                bgcolor: 'rgba(0,0,0,0.5)',
                px: 2,
                py: 0.5,
                borderRadius: 2,
                zIndex: 10,
              }}
            >
              {viewerImageIndex + 1} / {post.images.length}
            </Typography>
          )}

          {/* Main image */}
          {post.images && post.images.length > 0 && (
            <Box
              sx={{
                maxWidth: '90vw',
                maxHeight: '90vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <img
                src={post.images[viewerImageIndex]?.url}
                alt={`Full view ${viewerImageIndex + 1}`}
                style={{
                  maxWidth: '100%',
                  maxHeight: '90vh',
                  objectFit: 'contain',
                }}
              />
            </Box>
          )}

          {/* Navigation arrows */}
          {post.images && post.images.length > 1 && (
            <>
              <IconButton
                onClick={viewerPrevImage}
                sx={{
                  position: 'absolute',
                  left: 16,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'white',
                  bgcolor: 'rgba(255,255,255,0.1)',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' },
                  width: 48,
                  height: 48,
                }}
              >
                <ChevronLeft sx={{ fontSize: 32 }} />
              </IconButton>
              <IconButton
                onClick={viewerNextImage}
                sx={{
                  position: 'absolute',
                  right: 16,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'white',
                  bgcolor: 'rgba(255,255,255,0.1)',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' },
                  width: 48,
                  height: 48,
                }}
              >
                <ChevronRight sx={{ fontSize: 32 }} />
              </IconButton>
            </>
          )}

          {/* Thumbnail strip */}
          {post.images && post.images.length > 1 && (
            <Box
              sx={{
                position: 'absolute',
                bottom: 20,
                left: '50%',
                transform: 'translateX(-50%)',
                display: 'flex',
                gap: 1,
                p: 1,
                bgcolor: 'rgba(0,0,0,0.5)',
                borderRadius: 2,
                maxWidth: '80vw',
                overflowX: 'auto',
              }}
            >
              {post.images.map((img, idx) => (
                <Box
                  key={idx}
                  onClick={() => setViewerImageIndex(idx)}
                  sx={{
                    width: 60,
                    height: 60,
                    borderRadius: 1,
                    overflow: 'hidden',
                    cursor: 'pointer',
                    border: idx === viewerImageIndex ? '2px solid white' : '2px solid transparent',
                    opacity: idx === viewerImageIndex ? 1 : 0.6,
                    transition: 'all 0.2s',
                    flexShrink: 0,
                    '&:hover': { opacity: 1 },
                  }}
                >
                  <img
                    src={img.url}
                    alt={`Thumbnail ${idx + 1}`}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                  />
                </Box>
              ))}
            </Box>
          )}
        </Box>
      </Dialog>
    </>
  );
};

export default PostCard;
