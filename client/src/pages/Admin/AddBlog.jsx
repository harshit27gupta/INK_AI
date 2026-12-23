import React, { useRef } from 'react'
import { assets } from '../../assets/assets'
import { useEffect, useState } from 'react'
import Quill from 'quill'
import { useAppContext } from '../../Context/AppContext'
import toast from 'react-hot-toast'
import { parse } from 'marked';
import { useQueryClient } from '@tanstack/react-query';
import 'quill/dist/quill.snow.css';
import { cleanHtml } from '../../utils/cleanHtml';
import { refreshPostLists } from '../../utils/queries';

const AddBlog = () => {
    const { value } = useAppContext();
    const { axios,user } = value;
    const role = user?.role || 'user';
    const editorRef = useRef(null);
    const quillRef = useRef(null);
    const [image, setImage] = useState(false);
    const [title, setTitle] = useState('');
    const [subTitle, setSubTitle] = useState('');
    const [category, setCategory] = useState('Startup');
   const [saving,setSaving]=useState(null); // 'draft' or 'publish' while a post is being saved
   const [loading,setLoading]=useState(false);
   const queryClient=useQueryClient();
    const categories = ["Startup", "Technology", "Lifestyle", "Finance"];

    useEffect(() => {
        // Initiate Quill only once
        if (!quillRef.current && editorRef.current) {
            quillRef.current = new Quill(editorRef.current, {
                theme: 'snow',
                placeholder: 'Share your thoughts...'
            });
        }
    }, []);
    

    const onSubmitHandler = async (e) => {
        e.preventDefault();
        if (!image) return toast.error("Please add a thumbnail image");
        // Enter in a text box counts as the first button, which is "Save as draft".
        const isPublished = e.nativeEvent.submitter?.value === 'publish';
        try{
        setSaving(isPublished ? 'publish' : 'draft');
           const blog={
            title,
            subTitle,
            category,
            description:quillRef.current.root.innerHTML,
            isPublished,
           }
           const formData=new FormData();
           formData.append("blog",JSON.stringify(blog));
           formData.append("image",image);
           const url = role === 'admin' ? '/api/blog/add' : '/api/user/addBlog';
           const {data}=await axios.post(url,formData);
            if(data.success){
                setTitle('');
                setSubTitle('');
                setCategory('Startup');
                setImage(false);
                quillRef.current.root.innerHTML='';
                toast.success(isPublished ? "Your post is live." : "Draft saved. You can publish it whenever you are ready.");
                refreshPostLists(queryClient);
            }
        }catch(error){
            const backendMsg = error.response?.data?.message;
            toast.error(backendMsg || error.message);
        }finally{
            setSaving(null);
        }
    }

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) setImage(file);
        e.target.value = ''; // so that the same picture can be chosen again
    }

    const generateDescription = async () => {
        // AI description logic
        if(!title){
            toast.error("Title is required");
            return;
        }
        if (quillRef.current.getText().trim() && !window.confirm("Replace the text you have now with a new AI post?")) return;
      try{
        setLoading(true);
        const {data}=await axios.post("/api/blog/generate",{prompt:title});
        if(data.success){
            quillRef.current.root.innerHTML=cleanHtml(parse(data.content));
        }
        else{
            toast.error(data.message);
        }
      }catch(error){
        const backendMsg = error.response?.data?.message;
        toast.error(backendMsg || error.message);
    }finally{
        setLoading(false);
    }
}
    return (
        <div className="md:ml-64 min-h-screen px-4 pt-4 pb-28 md:p-8 bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 flex items-center justify-center">
            <form onSubmit={onSubmitHandler} className="w-full max-w-2xl bg-white/10 backdrop-blur-md rounded-2xl shadow-2xl border border-white/20 p-4 sm:p-8 flex flex-col gap-6">
                <h1 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-2 text-center">Add New Blog</h1>
                <div className="flex flex-col items-center gap-2">
                    <label htmlFor="image" className="cursor-pointer flex flex-col items-center justify-center w-40 h-40 bg-white/20 border-2 border-dashed border-white/30 rounded-xl hover:bg-white/30 transition-all aspect-square">
                        <img src={!image ? assets.upload_area : URL.createObjectURL(image)} alt="Upload" width={96} height={96} className="w-24 h-24 object-contain" />
                        <input type="file" id='image' accept="image/jpeg,image/png,image/webp,image/gif,image/avif" className="sr-only" onChange={handleImageChange} />
                        <span className="text-xs text-zinc-200 mt-2">Upload Thumbnail</span>
                    </label>
                </div>
                <div className="flex flex-col gap-1">
                    <label className="font-semibold text-zinc-200">Blog Title</label>
                    <input type="text" placeholder='Enter Blog Title' value={title} onChange={(e) => setTitle(e.target.value)} required className="rounded-lg px-4 py-3 bg-white/20 text-zinc-100 placeholder-zinc-400 border border-white/20 focus:outline-none focus:ring-2 focus:ring-indigo-400 transition-all" />
                </div>
                <div className="flex flex-col gap-1">
                    <label className="font-semibold text-zinc-200">Sub Title</label>
                    <input type="text" placeholder='Enter Sub Title' value={subTitle} onChange={(e) => setSubTitle(e.target.value)} required className="rounded-lg px-4 py-3 bg-white/20 text-zinc-100 placeholder-zinc-400 border border-white/20 focus:outline-none focus:ring-2 focus:ring-indigo-400 transition-all" />
                </div>
                <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <label className="font-semibold text-zinc-200">Blog Description</label>
                        <button
                            type="button"
                            disabled={loading}
                            onClick={generateDescription}
                            className="cursor-pointer px-4 py-1.5 text-xs rounded-full font-medium bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-md hover:from-pink-500 hover:to-indigo-500 transition-all focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:opacity-60 disabled:cursor-wait"
                        >
                            {loading ? "Writing..." : "Generate with AI"}
                        </button>
                    </div>
                    <div className="editor relative bg-white/10 rounded-xl border border-white/20 p-2 sm:p-4 min-h-[320px]">
                        <div ref={editorRef} className="min-h-[240px] bg-transparent" />
                        {loading && (
                            <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-indigo-950/80 rounded-xl z-10 text-center text-zinc-100 px-4">
                                <span className="inline-block w-10 h-10 border-4 border-t-transparent border-indigo-400 border-r-purple-400 border-b-pink-400 border-l-indigo-400 rounded-full animate-spin"></span>
                                <span>Writing your post. This can take up to a minute.</span>
                            </div>
                        )}
                    </div>
                </div>
                <div className="flex flex-col gap-6 mt-6">
  <div className="flex flex-col gap-1 relative">
    <label className="font-semibold text-zinc-200">Blog Category</label>
    <div className="bg-white/10 backdrop-blur-md rounded-xl border border-white/20 px-4 py-3 relative">
    <select
  value={category}
  onChange={e => setCategory(e.target.value)}
  name="category"
  className="w-full rounded-lg bg-transparent text-zinc-100 border-none pr-10 focus:outline-none focus:ring-0 focus:border-none transition-all font-medium appearance-none cursor-pointer"
  required
>

        <option value="" disabled>Select category</option>
        {categories.map((item, index) => (
          <option key={index} value={item} className="text-zinc-900">{item}</option>
        ))}
      </select>

      <div className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-zinc-200">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24">
          <path fill="currentColor" d="M7 10l5 5 5-5H7z" />
        </svg>
      </div>
    </div>
  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-4 mt-4">
                    <button
                        disabled={saving || loading}
                        type="submit"
                        value="draft"
                        className="flex-1 py-3 font-bold rounded-lg bg-white/10 border border-white/30 text-zinc-100 hover:bg-white/20 transition-all text-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:opacity-60"
                    >
                        {saving === 'draft' ? "Saving..." : "Save as draft"}
                    </button>
                    <button
                        disabled={saving || loading}
                        type="submit"
                        value="publish"
                        className="flex-1 py-3 font-bold rounded-lg bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-lg hover:from-pink-500 hover:to-indigo-500 transition-all text-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:opacity-60"
                    >
                        {saving === 'publish' ? "Publishing..." : "Publish"}
                    </button>
                </div>
            </form>
        </div>
    )
}

export default AddBlog