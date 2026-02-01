import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Alert,
  CircularProgress,
  IconButton,
  LinearProgress,
  ImageList,
  ImageListItem,
  ImageListItemBar,
} from '@mui/material';
import { PhotoLibrary, Close, ArrowBack, AddPhotoAlternate } from '@mui/icons-material';
import { postService } from '../../services/postService';

interface ImagePreview {
  file: File;
  preview: string;
}

const CreatePost: React.FC = () => {
  const [content, setContent] = useState('');
  const [images, setImages] = useState<ImagePreview[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const remainingSlots = 5 - images.length;
    if (remainingSlots <= 0) {
      setError('Maximum 5 images allowed');
      return;
    }

    const newFiles = Array.from(files).slice(0, remainingSlots);
    const validFiles: ImagePreview[] = [];

    newFiles.forEach((file) => {
      if (!file.type.startsWith('image/')) {
        setError('Only image files are allowed');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError('Image size must be less than 5MB');
        return;
      }
      validFiles.push({
        file,
        preview: URL.createObjectURL(file),
      });
    });

    setImages((prev) => [...prev, ...validFiles]);
    setError('');
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeImage = (index: number) => {
    setImages((prev) => {
      const newImages = [...prev];
      URL.revokeObjectURL(newImages[index].preview);
      newImages.splice(index, 1);
      return newImages;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!content.trim() && images.length === 0) {
      setError('Please add some content or at least one image');
      return;
    }

    setLoading(true);
    setUploadProgress(0);

    try {
      await postService.createPost(
        {
          content: content.trim() || undefined,
          images: images.length > 0 ? images.map((img) => img.file) : undefined,
        },
        (progress) => setUploadProgress(progress)
      );
      
      // Cleanup previews
      images.forEach((img) => URL.revokeObjectURL(img.preview));
      navigate('/feed');
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Failed to create post. Please try again.');
      }
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: '#f5f5f5',
        pt: 10,
        pb: 4,
        px: 2,
      }}
    >
      <Box sx={{ maxWidth: 600, mx: 'auto' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <IconButton onClick={() => navigate('/feed')} sx={{ mr: 1 }}>
            <ArrowBack />
          </IconButton>
          <Typography variant="h5" fontWeight={600}>
            Create Post
          </Typography>
        </Box>

        <Card sx={{ borderRadius: 3 }}>
          <CardContent sx={{ p: 3 }}>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
                {error}
              </Alert>
            )}

            {loading && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Uploading... {uploadProgress}%
                </Typography>
                <LinearProgress variant="determinate" value={uploadProgress} />
              </Box>
            )}

            <form onSubmit={handleSubmit}>
              <TextField
                fullWidth
                multiline
                rows={4}
                placeholder="What's on your mind?"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                variant="outlined"
                disabled={loading}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                  },
                }}
              />

              {/* Image Previews */}
              {images.length > 0 && (
                <Box sx={{ mt: 2 }}>
                  <ImageList
                    sx={{ width: '100%', maxHeight: 300 }}
                    cols={images.length === 1 ? 1 : images.length === 2 ? 2 : 3}
                    rowHeight={164}
                  >
                    {images.map((img, index) => (
                      <ImageListItem key={index}>
                        <img
                          src={img.preview}
                          alt={`Preview ${index + 1}`}
                          loading="lazy"
                          style={{
                            height: '100%',
                            objectFit: 'cover',
                            borderRadius: 8,
                          }}
                        />
                        <ImageListItemBar
                          sx={{
                            background: 'transparent',
                          }}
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
                              onClick={() => removeImage(index)}
                              disabled={loading}
                            >
                              <Close fontSize="small" />
                            </IconButton>
                          }
                          actionPosition="right"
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

              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mt: 2,
                }}
              >
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                  <Button
                    variant="outlined"
                    startIcon={images.length > 0 ? <AddPhotoAlternate /> : <PhotoLibrary />}
                    onClick={() => fileInputRef.current?.click()}
                    disabled={loading || images.length >= 5}
                    sx={{ borderRadius: 2 }}
                  >
                    {images.length > 0 
                      ? `Add More (${images.length}/5)` 
                      : 'Add Images'}
                  </Button>
                </Box>

                <Button
                  type="submit"
                  variant="contained"
                  disabled={loading || (!content.trim() && images.length === 0)}
                  sx={{ borderRadius: 2, px: 4, minWidth: 100 }}
                >
                  {loading ? <CircularProgress size={24} color="inherit" /> : 'Post'}
                </Button>
              </Box>
            </form>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
};

export default CreatePost;
