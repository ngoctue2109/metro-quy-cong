// Chỉ lưu token phiên đăng nhập; dữ liệu nghiệp vụ luôn lấy từ Express.
const key=mode=>`metro-express-token-${mode}`;
export const tokenOf=mode=>sessionStorage.getItem(key(mode));
export const clearToken=mode=>sessionStorage.removeItem(key(mode));
export async function api(mode,path,method='GET',body){
    const token=tokenOf(mode);
    const response=await fetch(`/api${path}`,{
        method,headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(token?{Authorization:`Bearer ${token}`}:{})},
        ...(body===undefined?{}:{body:JSON.stringify(body)})
    });
    let result;
    try{result=await response.json();}catch{throw new Error('Máy chủ không trả dữ liệu JSON. Kiểm tra cấu hình API.');}
    if(!response.ok){const err=new Error(result.message||'Lỗi kết nối máy chủ.');err.status=response.status;throw err;}
    return result;
}
export async function startSession(mode,path,body){
    const result=await api(mode,path,'POST',body);
    sessionStorage.setItem(key(mode),result.token);
    return result.user;
}
