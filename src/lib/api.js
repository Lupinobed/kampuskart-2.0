import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    }
  }
);
window._sb = supabase;

const api = {
  auth: {
    async login({ email, password }) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      
      let profile = null;
      try {
        profile = await Promise.race([
          api.auth.getProfile(data.user.id),
          new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 3000))
        ]);
      } catch (error) {
        console.warn("Login profile fetch timeout or error:", error.message);
        profile = null;
      }

      return { 
        id: data.user.id, 
        name: profile?.name || data.user.email.split("@")[0], 
        email: data.user.email, 
        phone: profile?.phone 
      };
    },
    async register({ name, email, password, phone }) {
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: { data: { name, phone } }
      });
      if (error) throw new Error(error.message);
      
      await new Promise(r => setTimeout(r, 1000));
      return { id: data.user.id, name, email: data.user.email, phone };
    },
    async logout() {
      await supabase.auth.signOut();
    },
    async getProfile(userId) {
      try {
        const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).single();
        if (error) throw error;
        return data;
      } catch (error) {
        console.warn("Profile fetch error:", error.message);
        return null;
      }
    },
    async getSession() {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return null;
      const user = data.session.user;
      let profile = null;
      try {
        profile = await Promise.race([
          api.auth.getProfile(user.id),
          new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 3000))
        ]);
      } catch {
        profile = null;
      }
      return { id: user.id, name: profile?.name || user.email, email: user.email, phone: profile?.phone };
    },
  },
  listings: {
    async getAll({ category, search } = {}) {
      let query = supabase
        .from("listings")
        .select("*")
        .order("created_at", { ascending: false });
      if (category && category !== "all") query = query.eq("category", category);
      if (search) query = query.ilike("title", `%${search}%`);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return data || [];
    },
    async create({ title, description, price, category, location, image_url }) {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (!session || !session.user) throw new Error("Not logged in");
      const profile = await api.auth.getProfile(session.user.id);
      const insertData = {
        title, description, price, category, location, image_url,
        seller_id: session.user.id,
        seller_name: profile?.name || session.user.email.split("@")[0],
        seller_phone: profile?.phone || null,
      };
      const { data, error } = await supabase
        .from("listings")
        .insert(insertData)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
    async update(id, body) {
      const { data, error } = await supabase.from("listings").update(body).eq("id", id).select().single();
      if (error) throw new Error(error.message);
      return data;
    },
    async delete(id) {
      const { error } = await supabase.from("listings").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    async getUserListings(userId) {
      const { data, error } = await supabase.from("listings").select("*").eq("seller_id", userId).order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data || [];
    }
  },
  upload: {
    async image(file) {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");
      const ext = file.name.split(".").pop();
      const filename = `${session.user.id}/${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("listings").upload(filename, file, { upsert: true });
      if (error) throw new Error(error.message);
      const { data } = supabase.storage.from("listings").getPublicUrl(filename);
      return data.publicUrl;
    }
  }
};

export { api, supabase };
