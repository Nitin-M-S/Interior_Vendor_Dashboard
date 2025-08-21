import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { RefreshCw, Plus } from 'lucide-react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
    useGetVendorProfileQuery,
} from '../store/api';

const API_BASE_URL = 'http://localhost:5001/api/posts';
const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api'
// console.log(BASE_URL);

const AddPost = () => {
    const navigate = useNavigate();
    const { isAuthenticated } = useSelector((state) => state.auth);
    const [videoFile, setVideoFile] = useState(null);
    const [videoPreview, setVideoPreview] = useState(null);
    const [caption, setCaption] = useState('');
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);

    const fileInputRef = useRef(null);


    const axiosInstance = axios.create();
    const token = localStorage.getItem('token');
    if (token) {
        axiosInstance.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }

    const { data: vendorData } =
        useGetVendorProfileQuery(undefined, {
            skip: !isAuthenticated,
        });

    const vendor = useMemo(() => vendorData?.data?.vendor, [vendorData]);
    // console.log(vendor);

    const fetchPosts = async (pageNum = 1) => {

        if (!vendor || !vendor._id) {
            setError('Vendor information not loaded yet');
            setLoading(false);
            return;
        }

        setLoading(true);
        try {
            const res = await axiosInstance.get(`${BASE_URL}/posts/vendors`, {
                params: { vendorId: vendor._id, uid: vendor.firebaseUid, page: pageNum, limit: 10 },
            });

            const newPosts = res.data.data.posts;
            setPosts((prev) => (pageNum === 1 ? newPosts : [...prev, ...newPosts]));

            setHasMore(pageNum < res.data.data.totalPages);
            setPage(pageNum);

            console.log('POST API Response:', newPosts);
        }
        catch (e) {
            setError('Failed to load posts');
            console.log(e);
        }
        finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPosts();
    }, [vendor]);

    useEffect(() => {
        console.log('🔍 DEBUG - Vendor Data:', vendor);
        setError("")
    }, [vendor]);




    const onVideoChange = (e) => {
        const file = e.target.files[0];
        if (file && file.type.startsWith('video/')) {
            setVideoFile(file);
            setError('');
            const url = URL.createObjectURL(file);
            setVideoPreview(url);
        } else {
            setError('Please select a valid video file');
            setVideoFile(null);
            setVideoPreview(null);
        }
    };

    const handleUpload = async (e) => {

        e.preventDefault();
        if (!videoFile) {
            setError('Please select a video file to upload');
            return;
        }
        if (!vendor._id) {
            setError('Vendor ID missing; ensure you are logged in as vendor');
            return;
        }
        setUploading(true);
        setError('');
        try {
            const formData = new FormData();
            formData.append('video', videoFile);
            formData.append('caption', caption);
            formData.append('vendorId', vendor._id);

            const res = await axiosInstance.post(API_BASE_URL, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            setPosts((prev) => [res.data.data.post, ...prev]);
            setCaption('');
            setVideoFile(null);
            setVideoPreview(null);
            if (fileInputRef.current) fileInputRef.current.value = '';
        } catch (error) {
            setError(error.response?.data?.message || 'Upload failed');
        } finally {
            setUploading(false);
        }
    };

    const likePost = async (id) => {
        try {
            const res = await axiosInstance.patch(`${API_BASE_URL}/${id}/like`);
            const updatedPost = res.data.data.post;
            setPosts((prev) => prev.map((p) => (p._id === id ? updatedPost : p)));
        } catch (err) {
            setError('Failed to like post', err);
        }
    };

    if (!isAuthenticated) {
        return (
            <div className="p-6 max-w-md mx-auto text-center">
                <p>Please log in to upload and view posts.</p>
                <Button onClick={() => navigate('/login')}>Go to Login</Button>
            </div>
        );
    }

    return (
        <div className="max-w-lg mx-auto p-4 space-y-4">
            <h1 className="text-2xl font-semibold">Add New Video Post</h1>

            {error && <p className="text-red-600">{error}</p>}

            <form onSubmit={handleUpload} className="space-y-4">
                <input
                    type="file"
                    accept="video/*"
                    onChange={onVideoChange}
                    ref={fileInputRef}
                    disabled={uploading}
                    required
                />
                {videoPreview && (
                    <video src={videoPreview} controls className="w-full rounded-md" />
                )}

                <Textarea
                    placeholder="Write a caption..."
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    disabled={uploading}
                    rows={3}
                />

                <Button type="submit" disabled={uploading}>
                    {uploading ? (
                        <>
                            <RefreshCw className="inline mr-2 animate-spin" size={16} />
                            Uploading...
                        </>
                    ) : (
                        <>
                            <Plus className="inline mr-2" size={16} /> Upload Post
                        </>
                    )}
                </Button>
            </form>

            <hr />

            <h2 className="text-xl font-semibold">Posts Feed</h2>
            {loading && <p>Loading posts...</p>}

            {posts.length === 0 && !loading && <p>No posts available.</p>}

            <div className="space-y-6">
                {posts.map((post, index) => (
                    <div key={post._id} className="border rounded p-3 bg-gray-50">
                        <h1>{`Post:- ${index + 1}`}</h1>
                        <video
                            src={post.videoURL}
                            controls
                            className="w-70 h-80 rounded mb-2"
                            preload="metadata"
                        />
                        <p className="mb-2"><strong>{post.caption || <i>No caption</i>}</strong></p>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => likePost(post._id)}
                            className="flex items-center space-x-1"
                            disabled={uploading}
                        >
                            <span>{post.likes || 0}</span>
                        </Button>
                    </div>
                ))}
            </div>

            {hasMore && !loading && (
                <div className="text-center mt-6">
                    <Button onClick={() => fetchPosts(page + 1)}>Load More</Button>
                </div>
            )}
        </div>
    );
};

export default AddPost;
