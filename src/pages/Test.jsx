// import { Button } from '@/components/ui/button';
// import { Input } from '@/components/ui/input';
// import { Label } from '@/components/ui/label';
// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue,
// } from '@/components/ui/select';
// import { Textarea } from '@/components/ui/textarea';
// import {
//   Plus,
//   RefreshCw,
//   Save,
//   Trash2,
//   X,
//   Play,
//   ImagePlus,
//   Video,
// } from 'lucide-react';
// import { useState } from 'react';

// export const ProductEditModal = ({ product, onClose, onSave, categories }) => {
//   const [formData, setFormData] = useState({
//     name: product?.name || '',
//     category: product?.category || '',
//     shortDescription: product?.shortDescription || '',
//     fullDescription: product?.fullDescription || '',
//     priceRange: {
//       min: product?.priceRange?.min || '',
//       max: product?.priceRange?.max || '',
//     },
//     consultationFee: product?.consultationFee || '',
//     features: product?.features || [''],
//     tags: product?.tags || [''],
//     customizablePackages: product?.customizablePackages || false,
//     thumbnailImage: product?.thumbnailImage || null,
//     gallery: product?.gallery || [],
//   });

//   const [saving, setSaving] = useState(false);
//   const [error, setError] = useState('');

//   const handleInputChange = (field, value) => {
//     if (field.includes('.')) {
//       const [parent, child] = field.split('.');
//       setFormData((prev) => ({
//         ...prev,
//         [parent]: { ...prev[parent], [child]: value },
//       }));
//     } else {
//       setFormData((prev) => ({ ...prev, [field]: value }));
//     }
//   };

//   const handleArrayChange = (field, index, value) => {
//     setFormData((prev) => ({
//       ...prev,
//       [field]: prev[field].map((item, i) => (i === index ? value : item)),
//     }));
//   };

//   const addArrayItem = (field) => {
//     setFormData((prev) => ({
//       ...prev,
//       [field]: [...prev[field], ''],
//     }));
//   };

//   const removeArrayItem = (field, index) => {
//     if (formData[field].length > 1) {
//       setFormData((prev) => ({
//         ...prev,
//         [field]: prev[field].filter((_, i) => i !== index),
//       }));
//     }
//   };

//   // === Gallery Handlers ===
//   const handleGalleryDelete = (index) => {
//     setFormData((prev) => ({
//       ...prev,
//       gallery: prev.gallery.filter((_, i) => i !== index),
//     }));
//   };

//   const handleGalleryAdd = (type) => {
//     // placeholder, you’ll later connect file upload / cloudinary upload here
//     const newItem = {
//       url: '',
//       type,
//     };
//     setFormData((prev) => ({
//       ...prev,
//       gallery: [...prev.gallery, newItem],
//     }));
//   };

//   const handleSave = async () => {
//     setError('');

//     if (!formData.name.trim()) {
//       setError('Product name is required');
//       return;
//     }

//     if (!formData.category) {
//       setError('Category is required');
//       return;
//     }

//     if (!formData.shortDescription.trim()) {
//       setError('Short description is required');
//       return;
//     }

//     if (!formData.priceRange.min || !formData.priceRange.max) {
//       setError('Price range is required');
//       return;
//     }

//     if (
//       parseFloat(formData.priceRange.min) >= parseFloat(formData.priceRange.max)
//     ) {
//       setError('Maximum price must be greater than minimum price');
//       return;
//     }

//     setSaving(true);
//     try {
//       const updateData = {
//         ...formData,
//         features: formData.features.filter((f) => f.trim()),
//         tags: formData.tags.filter((t) => t.trim()),
//         priceRange: {
//           min: parseFloat(formData.priceRange.min),
//           max: parseFloat(formData.priceRange.max),
//         },
//         consultationFee: formData.consultationFee
//           ? parseFloat(formData.consultationFee)
//           : 0,
//       };

//       await onSave(product._id, updateData);
//       onClose();
//       console.log('Product updated successfully!');
//     } catch (err) {
//       setError(err.message || 'Failed to update product');
//     } finally {
//       setSaving(false);
//     }
//   };

//   if (!product) return null;

//   return (
//     <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
//       <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-hidden">
//         <div className="flex items-center justify-between p-6 border-b">
//           <h2 className="text-xl font-semibold">Edit Product</h2>
//           <Button variant="ghost" size="sm" onClick={onClose}>
//             <X className="w-4 h-4" />
//           </Button>
//         </div>

//         <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)] space-y-6">
//           {error && (
//             <div className="p-3 bg-red-50 border border-red-200 rounded-md">
//               <p className="text-sm text-red-600">{error}</p>
//             </div>
//           )}

//           {/* === Thumbnail === */}
//           <div>
//             <Label>Thumbnail</Label>
//             {formData.thumbnailImage ? (
//               <div className="relative w-32 h-32 mt-2 rounded overflow-hidden bg-gray-100">
//                 <img
//                   src={formData.thumbnailImage.url}
//                   alt="Thumbnail"
//                   className="w-full h-full object-cover"
//                 />
//                 <button
//                   type="button"
//                   className="absolute top-1 right-1 bg-white rounded-full p-1 shadow"
//                   onClick={() => handleInputChange('thumbnailImage', null)}
//                 >
//                   <Trash2 className="w-4 h-4 text-red-500" />
//                 </button>
//               </div>
//             ) : (
//               <Button
//                 type="button"
//                 variant="outline"
//                 size="sm"
//                 onClick={() =>
//                   handleInputChange('thumbnailImage', {
//                     url: '',
//                     type: 'image',
//                   })
//                 }
//                 className="mt-2"
//               >
//                 <ImagePlus className="w-4 h-4 mr-2" />
//                 Add Thumbnail
//               </Button>
//             )}
//           </div>

//           {/* === Gallery Section === */}
//           <div>
//             <Label>Gallery</Label>
//             <div className="grid grid-cols-3 gap-4 mt-2">
//               {formData.gallery.map((item, index) => (
//                 <div
//                   key={index}
//                   className="relative aspect-square rounded-lg overflow-hidden bg-gray-100"
//                 >
//                   {item.type === 'video' ? (
//                     <>
//                       <video
//                         src={item.url}
//                         className="w-full h-full object-cover"
//                         muted
//                       />
//                       <div className="absolute inset-0 flex items-center justify-center bg-black/30">
//                         <Play className="w-8 h-8 text-white opacity-80" />
//                       </div>
//                     </>
//                   ) : (
//                     <img
//                       src={item.url}
//                       alt={`Gallery ${index + 1}`}
//                       className="w-full h-full object-cover"
//                     />
//                   )}
//                   <button
//                     type="button"
//                     className="absolute top-1 right-1 bg-white rounded-full p-1 shadow"
//                     onClick={() => handleGalleryDelete(index)}
//                   >
//                     <Trash2 className="w-4 h-4 text-red-500" />
//                   </button>
//                 </div>
//               ))}
//             </div>

//             <div className="flex space-x-2 mt-3">
//               <Button
//                 type="button"
//                 variant="outline"
//                 size="sm"
//                 onClick={() => handleGalleryAdd('image')}
//               >
//                 <ImagePlus className="w-4 h-4 mr-2" />
//                 Add Image
//               </Button>
//               <Button
//                 type="button"
//                 variant="outline"
//                 size="sm"
//                 onClick={() => handleGalleryAdd('video')}
//               >
//                 <Video className="w-4 h-4 mr-2" />
//                 Add Video
//               </Button>
//             </div>
//           </div>

//           {/* === Existing form fields remain here === */}
//           {/* Name, category, descriptions, price, features, tags, etc. */}
//           {/* ... keep your existing JSX below ... */}
//         </div>

//         <div className="flex items-center justify-end space-x-3 p-6 border-t">
//           <Button variant="outline" onClick={onClose} disabled={saving}>
//             Cancel
//           </Button>
//           <Button onClick={handleSave} disabled={saving}>
//             {saving ? (
//               <>
//                 <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
//                 Saving...
//               </>
//             ) : (
//               <>
//                 <Save className="w-4 h-4 mr-2" />
//                 Save Changes
//               </>
//             )}
//           </Button>
//         </div>
//       </div>
//     </div>
//   );
// };
