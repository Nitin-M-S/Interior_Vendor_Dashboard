import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
  X,
  ImageIcon,
  VideoIcon,
} from 'lucide-react';
import React, { useState } from 'react';

export const ProductEditModal = ({ product, onClose, onSave, categories }) => {
  const [formData, setFormData] = useState({
    name: product?.name || '',
    category: product?.category || '',
    shortDescription: product?.shortDescription || '',
    fullDescription: product?.fullDescription || '',
    priceRange: {
      min: product?.priceRange?.min || '',
      max: product?.priceRange?.max || '',
    },
    consultationFee: product?.consultationFee || '',
    features: product?.features || [''],
    tags: product?.tags || [],
    customizablePackages: product?.customizablePackages || false,
    thumbnail: product?.thumbnailImage || '',
    gallery: product?.gallery || [],
    videos: product?.videos || [],
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [activeMediaTab, setActiveMediaTab] = useState('thumbnail');
  const [newTag, setNewTag] = useState('');
  const [suggestedTags] = useState([
    'Modern', 'Contemporary', 'Traditional', 'Minimalist',
    'Industrial', 'Scandinavian', 'Mid-Century', 'Victorian',
    'Art Deco', 'Bohemian', 'Rustic', 'Farmhouse',
    'Mediterranean', 'Colonial', 'Eclectic', 'Transitional',
    'Glam', 'Coastal', 'Country', 'Urban'
  ]);

  const handleInputChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setFormData((prev) => ({
        ...prev,
        [parent]: { ...prev[parent], [child]: value },
      }));
    } else {
      setFormData((prev) => ({ ...prev, [field]: value }));
    }
  };

  const handleArrayChange = (field, index, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].map((item, i) => (i === index ? value : item)),
    }));
  };

  const addArrayItem = (field) => {
    setFormData((prev) => ({
      ...prev,
      [field]: [...prev[field], ''],
    }));
  };

  const removeArrayItem = (field, index) => {
    if (formData[field].length > 1) {
      setFormData((prev) => ({
        ...prev,
        [field]: prev[field].filter((_, i) => i !== index),
      }));
    }
  };

  // Handle file uploads
  const handleFileUpload = (field, files, isMultiple = false) => {
    const fileArray = Array.from(files);
    const newFiles = [];
    
    fileArray.forEach(file => {
      const fileType = file.type.split('/')[0];
      const fileUrl = URL.createObjectURL(file);
      
      if (fileType === 'image') {
        newFiles.push({ type: 'image', url: fileUrl, file });
      } else if (fileType === 'video') {
        newFiles.push({ type: 'video', url: fileUrl, file });
      }
    });
    
    if (isMultiple) {
      setFormData(prev => ({
        ...prev,
        [field]: [...prev[field], ...newFiles]
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: newFiles[0]?.url || ''
      }));
    }
  };

  // Handle removing media items
  const removeMediaItem = (field, index) => {
    if (field === 'thumbnail') {
      setFormData(prev => ({ ...prev, thumbnail: '' }));
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: prev[field].filter((_, i) => i !== index)
      }));
    }
  };

  // Tag handlers
  const handleAddTag = (tag) => {
    if (tag && !formData.tags.includes(tag)) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tag]
      }));
    }
    setNewTag('');
  };

  const handleRemoveTag = (tagToRemove) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && newTag.trim()) {
      e.preventDefault();
      handleAddTag(newTag.trim());
    }
  };

  const handleSave = async () => {
    setError('');

    if (!formData.name.trim()) {
      setError('Product name is required');
      return;
    }

    if (!formData.category) {
      setError('Category is required');
      return;
    }

    if (!formData.shortDescription.trim()) {
      setError('Short description is required');
      return;
    }

    if (!formData.priceRange.min || !formData.priceRange.max) {
      setError('Price range is required');
      return;
    }

    if (
      parseFloat(formData.priceRange.min) >= parseFloat(formData.priceRange.max)
    ) {
      setError('Maximum price must be greater than minimum price');
      return;
    }

    setSaving(true);
    try {
      const updateData = {
        ...formData,
        features: formData.features.filter((f) => f.trim()),
        tags: formData.tags.filter((t) => t.trim()),
        priceRange: {
          min: parseFloat(formData.priceRange.min),
          max: parseFloat(formData.priceRange.max),
        },
        consultationFee: formData.consultationFee
          ? parseFloat(formData.consultationFee)
          : 0,
      };

      await onSave(product._id, updateData);
      onClose();
      console.log("Product updated successfully!");
      
    } catch (err) {
      setError(err.message || 'Failed to update product');
    } finally {
      setSaving(false);
    }
  };

  if (!product) return null;


  const handleTagToggle = (tag) => {
  setFormData(prev => {
    if (prev.tags.includes(tag)) {
      return {
        ...prev,
        tags: prev.tags.filter(t => t !== tag)
      };
    } else {
      return {
        ...prev,
        tags: [...prev.tags, tag]
      };
    }
  });
};

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold">Edit Product</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)] space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Media Management Section */}
          <div className="border rounded-md p-4">
            <h3 className="text-lg font-medium mb-4">Media Management</h3>
            
            <div className="border-b">
              <div className="flex mb-4">
                <button
                  className={`px-4 py-2 font-medium text-sm ${activeMediaTab === 'thumbnail' ? 'border-b-2 border-blue-500 text-blue-600' : 'text-gray-500'}`}
                  onClick={() => setActiveMediaTab('thumbnail')}
                >
                  Thumbnail
                </button>
                <button
                  className={`px-4 py-2 font-medium text-sm ${activeMediaTab === 'gallery' ? 'border-b-2 border-blue-500 text-blue-600' : 'text-gray-500'}`}
                  onClick={() => setActiveMediaTab('gallery')}
                >
                  Gallery
                </button>
                <button
                  className={`px-4 py-2 font-medium text-sm ${activeMediaTab === 'videos' ? 'border-b-2 border-blue-500 text-blue-600' : 'text-gray-500'}`}
                  onClick={() => setActiveMediaTab('videos')}
                >
                  Videos
                </button>
              </div>
            </div>
            
            {activeMediaTab === 'thumbnail' && (
              <div className="space-y-4 pt-4">
                {formData.thumbnail ? (
                  <div className="relative group">
                    <img 
                      src={formData.thumbnail} 
                      alt="Thumbnail" 
                      className="w-full h-48 object-cover rounded-md"
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button 
                        variant="destructive"
                        size="sm"
                        onClick={() => removeMediaItem('thumbnail')}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Remove
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="border-2 border-dashed rounded-md p-8 text-center">
                    <ImageIcon className="w-12 h-12 mx-auto text-gray-400 mb-2" />
                    <p className="text-sm text-gray-500 mb-4">No thumbnail image</p>
                    <Label htmlFor="thumbnail-upload" className="cursor-pointer">
                      <Button as="span">
                        <Upload className="w-4 h-4 mr-2" />
                        Upload Thumbnail
                      </Button>
                      <Input
                        id="thumbnail-upload"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleFileUpload('thumbnail', e.target.files, false)}
                      />
                    </Label>
                  </div>
                )}
              </div>
            )}
            
            {activeMediaTab === 'gallery' && (
              <div className="pt-4">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {formData.gallery.map((item, index) => (
                    <div key={index} className="relative group">
                      {item.type === 'image' ? (
                        <img 
                          src={item.url} 
                          alt={`Gallery ${index + 1}`} 
                          className="w-full h-32 object-cover rounded-md"
                        />
                      ) : (
                        <div className="relative w-full h-32 bg-gray-200 rounded-md flex items-center justify-center">
                          <VideoIcon className="w-8 h-8 text-gray-400" />
                          <Button 
                            className="absolute inset-0 flex items-center justify-center" 
                            variant="ghost"
                          >
                            <Plus className="w-6 h-6" />
                          </Button>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button 
                          variant="destructive" 
                          size="sm"
                          onClick={() => removeMediaItem('gallery', index)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  
                  <Label htmlFor="gallery-upload" className="cursor-pointer">
                    <div className="border-2 border-dashed rounded-md h-32 flex flex-col items-center justify-center text-gray-500 hover:text-gray-700 transition-colors">
                      <Plus className="w-8 h-8 mb-2" />
                      <span className="text-sm">Add Media</span>
                    </div>
                    <Input
                      id="gallery-upload"
                      type="file"
                      accept="image/*,video/*"
                      multiple
                      className="hidden"
                      onChange={(e) => handleFileUpload('gallery', e.target.files, true)}
                    />
                  </Label>
                </div>
              </div>
            )}
            
            {activeMediaTab === 'videos' && (
              <div className="space-y-4 pt-4">
                {formData.videos.map((video, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-md">
                    <div className="flex items-center">
                      <VideoIcon className="w-5 h-5 mr-3 text-gray-500" />
                      <span className="text-sm truncate max-w-xs">
                        {video.url}
                      </span>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => removeMediaItem('videos', index)}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                ))}
                
                <Label htmlFor="video-upload" className="cursor-pointer">
                  <Button variant="outline" className="w-full">
                    <Upload className="w-4 h-4 mr-2" />
                    Add Video
                  </Button>
                  <Input
                    id="video-upload"
                    type="file"
                    accept="video/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFileUpload('videos', e.target.files, true)}
                  />
                </Label>
                
                <div className="mt-4 p-3 bg-blue-50 rounded-md">
                  <p className="text-sm text-blue-700">
                    You can also paste video URLs from YouTube or Vimeo in the description field.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Product Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Enter product name"
              />
            </div>

            <div>
              <Label htmlFor="category">Category *</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => handleInputChange('category', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat._id} value={cat.title}>
                      {cat.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="shortDescription">Short Description *</Label>
            <Textarea
              id="shortDescription"
              value={formData.shortDescription}
              onChange={(e) =>
                handleInputChange('shortDescription', e.target.value)
              }
              placeholder="Brief description"
              rows={2}
            />
          </div>

          <div>
            <Label htmlFor="fullDescription">Full Description</Label>
            <Textarea
              id="fullDescription"
              value={formData.fullDescription}
              onChange={(e) =>
                handleInputChange('fullDescription', e.target.value)
              }
              placeholder="Detailed description"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="priceMin">Min Price (₹) *</Label>
              <Input
                id="priceMin"
                type="number"
                value={formData.priceRange.min}
                onChange={(e) =>
                  handleInputChange('priceRange.min', e.target.value)
                }
                placeholder="0"
              />
            </div>
            <div>
              <Label htmlFor="priceMax">Max Price (₹) *</Label>
              <Input
                id="priceMax"
                type="number"
                value={formData.priceRange.max}
                onChange={(e) =>
                  handleInputChange('priceRange.max', e.target.value)
                }
                placeholder="0"
              />
            </div>
            <div>
              <Label htmlFor="consultationFee">Consultation Fee (₹)</Label>
              <Input
                id="consultationFee"
                type="number"
                value={formData.consultationFee}
                onChange={(e) =>
                  handleInputChange('consultationFee', e.target.value)
                }
                placeholder="0"
              />
            </div>
          </div>

          {/* Features */}
          <div>
            <Label>Features</Label>
            {formData.features.map((feature, index) => (
              <div key={index} className="flex items-center space-x-2 mt-2">
                <Input
                  value={feature}
                  onChange={(e) =>
                    handleArrayChange('features', index, e.target.value)
                  }
                  placeholder="Enter feature"
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => removeArrayItem('features', index)}
                  disabled={formData.features.length === 1}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => addArrayItem('features')}
              className="mt-2">
              <Plus className="w-4 h-4 mr-2" />
              Add Feature
            </Button>
          </div>

          {/* Tags Section - Enhanced */}
          <div className="space-y-3">
            <Label>Tags</Label>
            
            {/* Selected Tags */}
            <div className="flex flex-wrap gap-2">
              {formData.tags.map((tag, index) => (
                <Badge 
                  key={index} 
                  variant="secondary"
                  className="px-3 py-1 flex items-center gap-1"
                >
                  {tag}
                  <button 
                    onClick={() => handleRemoveTag(tag)}
                    className="ml-1 rounded-full hover:bg-gray-200 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
              
              {formData.tags.length === 0 && (
                <p className="text-sm text-gray-500 italic">No tags added yet</p>
              )}
            </div>
            
            {/* Add Tag Input */}
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Input
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Type a tag and press Enter"
                  className="pr-10"
                />
                {newTag && (
                  <button 
                    onClick={() => setNewTag('')}
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <Button 
                type="button" 
                onClick={() => handleAddTag(newTag.trim())}
                disabled={!newTag.trim()}
              >
                <Plus className="w-4 h-4 mr-1" />
                Add
              </Button>
            </div>
            
            {/* Suggested Tags */}
<div className="space-y-4">
  <div className="flex items-center justify-between">
    <Label>Interior Design Tags</Label>
    <div className="flex items-center space-x-2">
      <span className="text-sm text-gray-500">
        {formData.tags.length} selected
      </span>
      {formData.tags.length > 0 && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setFormData(prev => ({ ...prev, tags: [] }))}>
          Clear All
        </Button>
      )}
    </div>
  </div>

  {/* Selected Tags Display */}
  {formData.tags.length > 0 && (
    <div className="flex flex-wrap gap-2 p-3 bg-gray-50 rounded-lg">
      {formData.tags.map((tag) => (
        <Badge
          key={tag}
          variant="secondary"
          className="bg-blue-100 text-blue-800 hover:bg-blue-200 cursor-pointer"
          onClick={() => handleTagToggle(tag)}>
          {tag}
          <X className="w-3 h-3 ml-1" />
        </Badge>
      ))}
    </div>
  )}

  {/* Available Tags Grid */}
  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-64 overflow-y-auto p-3 border rounded-lg">
    {suggestedTags.map((tag) => (
      <div
        key={tag}
        className={`flex items-center space-x-2 p-2 rounded-lg cursor-pointer transition-colors ${formData.tags.includes(tag)
          ? 'bg-blue-100 border-blue-300'
          : 'bg-gray-50 hover:bg-gray-100 border-gray-200'
          } border`}
        onClick={() => handleTagToggle(tag)}>
        <input
          type="checkbox"
          checked={formData.tags.includes(tag)}
          onChange={() => handleTagToggle(tag)}
          className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
        />
        <span className="text-sm font-medium text-gray-700 select-none">
          {tag}
        </span>
      </div>
    ))}
  </div>

  <p className="text-xs text-gray-500">
    Select multiple tags that best describe your product/service style
    and features.
  </p>
</div>          </div>

          <div className="flex items-center space-x-2">
            <input
              id="customizable"
              type="checkbox"
              checked={formData.customizablePackages}
              onChange={(e) =>
                handleInputChange('customizablePackages', e.target.checked)
              }
              className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
            />
            <Label htmlFor="customizable">Offers customizable packages</Label>
          </div>
        </div>

        <div className="flex items-center justify-end space-x-3 p-6 border-t">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};